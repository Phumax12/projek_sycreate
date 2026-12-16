const nodemailer = require('nodemailer');
const { createDownloadToken } = require('./downloadToken');

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function createTransporter() {
  const { SMTP_HOST, SMTP_USER, SMTP_PASSWORD } = process.env;
  const port = Number(process.env.SMTP_PORT || 587);
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASSWORD || !Number.isInteger(port) || port < 1) {
    throw new Error('SMTP belum dikonfigurasi. Isi SMTP_HOST, SMTP_PORT, SMTP_USER, dan SMTP_PASSWORD.');
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
  });
}

async function sendPurchaseDeliveryEmail(purchase) {
  const baseUrl = (process.env.PUBLIC_API_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/$/, '');
  const items = purchase.items.map((item) => {
    const token = createDownloadToken(purchase.orderId, item.designId.toString());
    const downloadUrl = new URL(
      `/api/purchases/${encodeURIComponent(purchase.orderId)}/email-download/${item.designId}?token=${encodeURIComponent(token)}`,
      baseUrl,
    ).toString();
    return { title: item.title, downloadUrl };
  });
  const from = process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER;
  const listText = items.map((item) => `${item.title}: ${item.downloadUrl}`).join('\n');
  const listHtml = items.map((item) => (
    `<li style="margin:0 0 14px"><strong>${escapeHtml(item.title)}</strong><br>`
    + `<a href="${escapeHtml(item.downloadUrl)}">Buka / unduh desain</a></li>`
  )).join('');

  await createTransporter().sendMail({
    from: { name: process.env.SMTP_FROM_NAME || 'Ruang Reka', address: from },
    to: purchase.customerEmail,
    subject: `Desain kamu sudah siap — ${purchase.orderId}`,
    text: [
      `Pembayaran untuk pesanan ${purchase.orderId} sudah berhasil.`,
      'Gunakan tautan berikut untuk membuka desain:',
      listText,
      'Tautan akses berlaku selama 30 hari. Simpan email ini dengan aman.',
    ].join('\n\n'),
    html: `
      <div style="max-width:560px;margin:0 auto;padding:32px 22px;font-family:Arial,sans-serif;color:#29241f">
        <p style="color:#c94b2b;font-size:12px;letter-spacing:2px">RUANG REKA</p>
        <h1 style="font-size:25px;font-weight:500">Pembayaran berhasil ✨</h1>
        <p>Terima kasih! Desain dari pesanan <strong>${escapeHtml(purchase.orderId)}</strong> sudah siap diakses.</p>
        <ul style="padding-left:20px">${listHtml}</ul>
        <p style="font-size:13px;color:#70665a">Tautan akses berlaku selama 30 hari. Simpan email ini dengan aman.</p>
      </div>
    `,
  });
}

module.exports = { sendPurchaseDeliveryEmail };
