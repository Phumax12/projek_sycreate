const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-unit-tests';
const { createDownloadToken, verifyDownloadToken } = require('../services/downloadToken');

test('email download token terikat ke pesanan dan desain', () => {
  const token = createDownloadToken('ORD-123', 'design-456');
  const claims = verifyDownloadToken(token);

  assert.equal(claims.orderId, 'ORD-123');
  assert.equal(claims.designId, 'design-456');
  assert.equal(claims.purpose, 'design-delivery');
});

test('email download token yang diubah ditolak', () => {
  const token = createDownloadToken('ORD-123', 'design-456');
  const tampered = `${token.slice(0, -1)}${token.endsWith('a') ? 'b' : 'a'}`;

  assert.throws(() => verifyDownloadToken(tampered));
});
