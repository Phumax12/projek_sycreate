const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-unit-tests';
const verifyToken = require('../middlewares/verifyToken');

test('JWT valid diverifikasi stateless tanpa query database', () => {
  const token = jwt.sign(
    { id: 'user-id', username: 'pembeli', role: 'user' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' },
  );
  const req = { headers: { authorization: `Bearer ${token}` } };
  let continued = false;

  verifyToken(req, {}, () => { continued = true; });

  assert.equal(continued, true);
  assert.equal(req.user.id, 'user-id');
  assert.equal(req.user.role, 'user');
});

test('JWT tidak valid ditolak dengan HTTP 401', () => {
  const req = { headers: { authorization: 'Bearer invalid-token' } };

  assert.throws(() => verifyToken(req, {}, () => {}), (error) => error.status === 401);
});
