const midtransClient = require('midtrans-client');

function isConfigured() {
  return Boolean(process.env.MIDTRANS_SERVER_KEY && process.env.MIDTRANS_CLIENT_KEY);
}

function getSnapClient() {
  if (!isConfigured()) {
    const error = new Error('Pembayaran belum dikonfigurasi. Isi MIDTRANS_SERVER_KEY dan MIDTRANS_CLIENT_KEY.');
    error.status = 503;
    throw error;
  }

  return new midtransClient.Snap({
    isProduction: process.env.MIDTRANS_IS_PRODUCTION === 'true',
    serverKey: process.env.MIDTRANS_SERVER_KEY,
    clientKey: process.env.MIDTRANS_CLIENT_KEY,
  });
}

function getPaymentStatus(notification) {
  if (notification.transaction_status === 'settlement') return 'paid';
  if (notification.transaction_status === 'capture') {
    return notification.fraud_status === 'accept' ? 'paid' : 'pending';
  }
  if (notification.transaction_status === 'cancel') return 'cancelled';
  if (['deny', 'expire'].includes(notification.transaction_status)) return 'failed';
  if (['refund', 'partial_refund'].includes(notification.transaction_status)) return 'refunded';
  return 'pending';
}

module.exports = { getSnapClient, getPaymentStatus, isConfigured };
