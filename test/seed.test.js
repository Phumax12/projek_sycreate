const test = require('node:test');
const assert = require('node:assert/strict');
const { USERS, DESIGNS } = require('../seed');

test('seed menyediakan akun demo dengan role yang didukung aplikasi', () => {
  assert.equal(USERS.length, 3);
  assert.deepEqual(USERS.map((user) => user.role), ['admin', 'user', 'user']);
  assert.ok(USERS.every((user) => user.password.length >= 8));
  assert.ok(USERS.every((user) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email)));
  assert.deepEqual(
    USERS.map(({ username, email, password, role }) => ({ username, email, password, role })),
    [
      { username: 'admin', email: 'admin@example.com', password: 'Admin12345', role: 'admin' },
      { username: 'pembeli1', email: 'pembeli1@example.com', password: 'User12345', role: 'user' },
      { username: 'pembeli2', email: 'pembeli2@example.com', password: 'User12345', role: 'user' },
    ],
  );
});

test('seed menyediakan desain demo valid dengan slug unik dan tautan placeholder', () => {
  assert.equal(DESIGNS.length, 8);
  assert.equal(new Set(DESIGNS.map((design) => design.slug)).size, DESIGNS.length);
  for (const design of DESIGNS) {
    assert.ok(design.title && design.description && design.category);
    assert.ok(Number.isSafeInteger(design.price) && design.price > 0);
    assert.match(new URL(design.previewImageUrl).protocol, /^https:$/);
    assert.match(design.deliveryUrl, /^https:\/\/example\.com\/demo-designs\//);
  }
});
