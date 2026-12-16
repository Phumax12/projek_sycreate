const test = require('node:test');
const assert = require('node:assert/strict');
const { getPaymentStatus } = require('../services/midtrans');

test('Midtrans status settlement membuka akses setelah pembayaran lunas', () => {
  assert.equal(getPaymentStatus({ transaction_status: 'settlement' }), 'paid');
});

test('capture hanya dianggap lunas jika fraud_status diterima', () => {
  assert.equal(getPaymentStatus({ transaction_status: 'capture', fraud_status: 'accept' }), 'paid');
  assert.equal(getPaymentStatus({ transaction_status: 'capture', fraud_status: 'challenge' }), 'pending');
});

test('status Midtrans gagal, batal, refund, dan pending dipetakan dengan benar', () => {
  assert.equal(getPaymentStatus({ transaction_status: 'deny' }), 'failed');
  assert.equal(getPaymentStatus({ transaction_status: 'cancel' }), 'cancelled');
  assert.equal(getPaymentStatus({ transaction_status: 'expire' }), 'failed');
  assert.equal(getPaymentStatus({ transaction_status: 'refund' }), 'refunded');
  assert.equal(getPaymentStatus({ transaction_status: 'pending' }), 'pending');
});
