const test = require('node:test');
const assert = require('node:assert/strict');
const Design = require('../models/designModel');
const Purchase = require('../models/purchaseModel');

const validDesign = {
  title: 'Template Sosial Media',
  slug: 'template-sosial-media',
  description: 'Template siap edit untuk sosial media.',
  category: 'Media Sosial',
  price: 25000,
  previewImageUrl: 'https://example.com/preview.jpg',
  deliveryUrl: 'https://www.canva.com/design/example',
};

test('desain produk valid dan tautan distribusi disembunyikan saat query', async () => {
  const design = new Design(validDesign);
  await assert.doesNotReject(design.validate());
  assert.equal(Design.schema.path('deliveryUrl').options.select, false);
});

test('desain menolak harga nol dan field wajib yang kosong', async () => {
  const design = new Design({ ...validDesign, price: 0, title: '' });
  await assert.rejects(design.validate(), (err) => Boolean(err.errors.price && err.errors.title));
});

test('transaksi memiliki status pending secara default dan hanya status pembayaran yang valid', async () => {
  const purchase = new Purchase({
    orderId: 'ORD-123',
    userId: '507f1f77bcf86cd799439011',
    customerEmail: 'buyer@example.com',
    items: [{
      designId: '507f1f77bcf86cd799439012',
      title: 'Template',
      slug: 'template',
      unitPrice: 25000,
    }],
    totalAmount: 25000,
  });
  await purchase.validate();
  assert.equal(purchase.paymentStatus, 'pending');
  assert.equal(purchase.deliveryEmailStatus, 'pending');

  purchase.paymentStatus = 'paid-by-client';
  await assert.rejects(purchase.validate());

  purchase.paymentStatus = 'pending';
  purchase.deliveryEmailStatus = 'unknown';
  await assert.rejects(purchase.validate());
});
