const jwt = require('jsonwebtoken');

const TOKEN_ISSUER = 'toko-desain-digital';
const TOKEN_AUDIENCE = 'paid-design-download';

function createDownloadToken(orderId, designId) {
  return jwt.sign(
    { orderId, designId, purpose: 'design-delivery' },
    process.env.JWT_SECRET,
    {
      algorithm: 'HS256',
      expiresIn: '30d',
      issuer: TOKEN_ISSUER,
      audience: TOKEN_AUDIENCE,
    },
  );
}

function verifyDownloadToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET, {
    algorithms: ['HS256'],
    issuer: TOKEN_ISSUER,
    audience: TOKEN_AUDIENCE,
  });
}

module.exports = { createDownloadToken, verifyDownloadToken };
