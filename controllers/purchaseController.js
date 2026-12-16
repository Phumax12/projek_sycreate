const crypto = require('node:crypto');
const Design = require('../models/designModel');
const Purchase = require('../models/purchaseModel');
const { errorHttp } = require('../middlewares/errorHandler');
const { getSnapClient, getPaymentStatus } = require('../services/midtrans');
const { sendPurchaseDeliveryEmail } = require('../services/emailService');
const { verifyDownloadToken } = require('../services/downloadToken');

function isAdmin(req) {
  return req.user.role === 'admin';
}

function validateEmail(email) {
  return typeof email === 'string'
    && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

exports.create = async (req, res) => {
  const { designIds, phone } = req.body;
  if (!Array.isArray(designIds) || designIds.length < 1 || designIds.length > 20) {
    throw errorHttp(400, 'designIds harus berisi 1 sampai 20 ID desain');
  }
  if (designIds.some((id) => typeof id !== 'string') || new Set(designIds).size !== designIds.length) {
    throw errorHttp(400, 'designIds berisi ID yang tidak valid atau duplikat');
  }
  if (!validateEmail(req.user.email)) {
    throw errorHttp(400, 'Akun ini belum memiliki alamat email yang valid. Daftar ulang dengan email yang benar.');
  }
  if (phone !== undefined && (typeof phone !== 'string' || phone.length > 30)) {
    throw errorHttp(400, 'Nomor telepon tidak valid');
  }

  const snap = getSnapClient();
  const designs = await Design.find({ _id: { $in: designIds }, isActive: true });
  if (designs.length !== designIds.length) {
    throw errorHttp(400, 'Satu atau lebih desain tidak tersedia untuk dibeli');
  }

  const items = designs.map((design) => ({
    designId: design._id,
    title: design.title,
    slug: design.slug,
    unitPrice: design.price,
  }));
  const totalAmount = items.reduce((total, item) => total + item.unitPrice, 0);
  if (!Number.isSafeInteger(totalAmount) || totalAmount < 1) {
    throw errorHttp(400, 'Total harga tidak valid');
  }

  const orderId = `ORD-${Date.now()}-${crypto.randomBytes(5).toString('hex')}`;
  const purchase = await Purchase.create({
    orderId,
    userId: req.user.id,
    customerEmail: req.user.email.trim().toLowerCase(),
    customerPhone: phone && phone.trim(),
    items,
    totalAmount,
  });

  let transaction;
  try {
    transaction = await snap.createTransaction({
      transaction_details: { order_id: orderId, gross_amount: totalAmount },
      item_details: items.map((item) => ({
        id: item.designId.toString(),
        price: item.unitPrice,
        quantity: 1,
        name: item.title.slice(0, 50),
      })),
      customer_details: {
        first_name: req.user.username || req.user.email,
        email: purchase.customerEmail,
        ...(purchase.customerPhone ? { phone: purchase.customerPhone } : {}),
      },
    });
  } catch (error) {
    purchase.paymentStatus = 'failed';
    await purchase.save();
    console.error('Gagal membuat pembayaran Midtrans:', error.message);
    throw errorHttp(502, 'Gagal membuat pembayaran Midtrans');
  }

  purchase.snapToken = transaction.token;
  purchase.snapRedirectUrl = transaction.redirect_url;
  await purchase.save();
  res.status(201).json({
    orderId: purchase.orderId,
    paymentStatus: purchase.paymentStatus,
    totalAmount: purchase.totalAmount,
    snapToken: purchase.snapToken,
    redirectUrl: purchase.snapRedirectUrl,
  });
};

exports.list = async (req, res) => {
  const filter = isAdmin(req) ? {} : { userId: req.user.id };
  const purchases = await Purchase.find(filter)
    .sort({ createdAt: -1 })
    .select('-snapToken');
  res.json(purchases);
};

exports.getByOrderId = async (req, res, next) => {
  const filter = { orderId: req.params.orderId };
  if (!isAdmin(req)) filter.userId = req.user.id;

  const purchase = await Purchase.findOne(filter).select('+snapToken');
  if (!purchase) return next(errorHttp(404, 'Transaksi tidak ditemukan'));
  res.json(purchase);
};

exports.getDownload = async (req, res, next) => {
  const filter = { orderId: req.params.orderId };
  if (!isAdmin(req)) filter.userId = req.user.id;
  const purchase = await Purchase.findOne(filter);
  if (!purchase) return next(errorHttp(404, 'Transaksi tidak ditemukan'));
  if (purchase.paymentStatus !== 'paid') {
    return next(errorHttp(403, 'Desain hanya dapat diunduh setelah pembayaran berhasil'));
  }

  const item = purchase.items.find((entry) => entry.designId.toString() === req.params.designId);
  if (!item) return next(errorHttp(404, 'Desain tidak ditemukan di transaksi ini'));

  const design = await Design.findById(item.designId).select('+deliveryUrl');
  if (!design) return next(errorHttp(404, 'File desain tidak tersedia'));
  res.json({ url: design.deliveryUrl });
};

exports.emailDownload = async (req, res, next) => {
  const { orderId, designId } = req.params;
  const { token } = req.query;
  if (typeof token !== 'string') return next(errorHttp(401, 'Tautan unduhan tidak valid'));

  let claims;
  try {
    claims = verifyDownloadToken(token);
  } catch {
    return next(errorHttp(401, 'Tautan unduhan tidak valid atau sudah kedaluwarsa'));
  }
  if (claims.purpose !== 'design-delivery'
    || claims.orderId !== orderId
    || claims.designId !== designId) {
    return next(errorHttp(403, 'Tautan ini tidak sesuai dengan desain yang diminta'));
  }

  const purchase = await Purchase.findOne({ orderId, paymentStatus: 'paid' });
  if (!purchase) return next(errorHttp(404, 'Pesanan lunas tidak ditemukan'));
  const itemExists = purchase.items.some((item) => item.designId.toString() === designId);
  if (!itemExists) return next(errorHttp(404, 'Desain tidak ditemukan di pesanan ini'));

  const design = await Design.findById(designId).select('+deliveryUrl');
  if (!design) return next(errorHttp(404, 'File desain tidak tersedia'));
  res.redirect(302, design.deliveryUrl);
};

async function deliverPaidPurchaseEmail(purchaseId) {
  const claimed = await Purchase.findOneAndUpdate(
    {
      _id: purchaseId,
      paymentStatus: 'paid',
      deliveryEmailStatus: { $in: ['pending', 'failed'] },
    },
    { $set: { deliveryEmailStatus: 'sending' } },
    { new: true },
  );
  if (!claimed) return false;

  try {
    await sendPurchaseDeliveryEmail(claimed);
    await Purchase.updateOne(
      { _id: claimed._id, deliveryEmailStatus: 'sending' },
      { $set: { deliveryEmailStatus: 'sent', deliveryEmailSentAt: new Date() } },
    );
    return true;
  } catch (error) {
    await Purchase.updateOne(
      { _id: claimed._id, deliveryEmailStatus: 'sending' },
      { $set: { deliveryEmailStatus: 'failed' } },
    );
    throw error;
  }
}

exports.midtransNotification = async (req, res) => {
  const { order_id: orderId } = req.body || {};
  if (typeof orderId !== 'string') throw errorHttp(400, 'Notifikasi Midtrans tidak valid');

  const purchase = await Purchase.findOne({ orderId });
  if (!purchase) throw errorHttp(404, 'Transaksi tidak ditemukan');

  const notification = await getSnapClient().transaction.notification(req.body);
  if (notification.order_id !== purchase.orderId
    || Number(notification.gross_amount) !== purchase.totalAmount) {
    throw errorHttp(400, 'Data transaksi Midtrans tidak cocok');
  }

  purchase.paymentStatus = getPaymentStatus(notification);
  if (notification.transaction_id) purchase.midtransTransactionId = notification.transaction_id;
  await purchase.save();

  if (purchase.paymentStatus === 'paid' && purchase.deliveryEmailStatus !== 'sent') {
    try {
      await deliverPaidPurchaseEmail(purchase._id);
    } catch (error) {
      console.error(`Email pesanan ${purchase.orderId} gagal dikirim:`, error.message);
      throw errorHttp(502, 'Pembayaran berhasil dicatat, tetapi email desain belum berhasil dikirim');
    }
  }

  const updated = await Purchase.findById(purchase._id).select('deliveryEmailStatus');
  res.status(200).json({
    received: true,
    deliveryEmailStatus: updated.deliveryEmailStatus,
  });
};

exports.retryDeliveryEmail = async (req, res, next) => {
  const purchase = await Purchase.findOne({ orderId: req.params.orderId });
  if (!purchase) return next(errorHttp(404, 'Transaksi tidak ditemukan'));
  if (purchase.paymentStatus !== 'paid') {
    return next(errorHttp(409, 'Email desain hanya dapat dikirim setelah pembayaran lunas'));
  }
  if (purchase.deliveryEmailStatus === 'sent') {
    return next(errorHttp(409, 'Email desain untuk transaksi ini sudah berhasil dikirim'));
  }
  if (purchase.deliveryEmailStatus === 'sending') {
    return next(errorHttp(409, 'Email desain sedang dikirim'));
  }

  try {
    await deliverPaidPurchaseEmail(purchase._id);
  } catch (error) {
    console.error(`Pengiriman ulang email pesanan ${purchase.orderId} gagal:`, error.message);
    throw errorHttp(502, 'Email desain belum berhasil dikirim');
  }

  res.json({ orderId: purchase.orderId, deliveryEmailStatus: 'sent' });
};
