const express = require('express');
const router = express.Router();
const c = require('../controllers/purchaseController');
const verifyToken = require('../middlewares/verifyToken');
const { checkoutRateLimit } = require('../middlewares/rateLimiters');

router.post('/midtrans/notification', c.midtransNotification);
router.get('/:orderId/email-download/:designId', c.emailDownload);
router.use(verifyToken);
router.post('/', checkoutRateLimit, c.create);
router.get('/', c.list);
router.get('/:orderId/download/:designId', c.getDownload);
router.get('/:orderId', c.getByOrderId);

module.exports = router;
