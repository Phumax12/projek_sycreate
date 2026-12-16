const express = require('express');
const router = express.Router();
const c = require('../controllers/designController');
const verifyToken = require('../middlewares/verifyToken');
const hanyaRole = require('../middlewares/hanyaRole');

router.use(verifyToken, hanyaRole('admin'));
router.get('/', c.listAdmin);
router.post('/', c.create);
router.put('/:id', c.update);
router.delete('/:id', c.remove);

module.exports = router;
