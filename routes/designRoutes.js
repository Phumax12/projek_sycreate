const express = require('express');
const router = express.Router();
const c = require('../controllers/designController');

router.get('/', c.listPublic);
router.get('/categories', c.listCategories);
router.get('/:slug', c.getPublicBySlug);

module.exports = router;
