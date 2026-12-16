const express = require('express');
const router = express.Router();
const c = require('../controllers/authController');
const verifyToken = require('../middlewares/verifyToken');
const { authRateLimit } = require('../middlewares/rateLimiters');

router.post('/register', authRateLimit, c.register);
router.post('/login', authRateLimit, c.login);
router.get('/me', verifyToken, c.me);

module.exports = router;