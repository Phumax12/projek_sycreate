const express = require('express');
const router = express.Router();
const c = require('../controllers/purchaseController');
const verifyToken = require('../middlewares/verifyToken');
const hanyaRole = require('../middlewares/hanyaRole');

router.post('/:orderId/retry-email', verifyToken, hanyaRole('admin'), c.retryDeliveryEmail);

module.exports = router;
