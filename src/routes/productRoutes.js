const express = require('express');
const productService = require('../services/productService');
const { authenticate, requireAdmin } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.get('/', authenticate, async (req, res, next) => {
  try {
    const products = await productService.listProducts({
      q: req.query.q,
      categoryId: req.query.categoryId,
      stockStatus: req.query.stockStatus,
      minPrice: req.query.minPrice,
      maxPrice: req.query.maxPrice,
      sort: req.query.sort,
    });
    res.json({ success: true, data: products });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const product = await productService.getProductById(Number(req.params.id));
    res.json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
});

router.post('/upload', authenticate, requireAdmin, upload.array('images', 8), async (req, res, next) => {
  try {
    const files = req.files || [];
    const urls = files.map((file) => `/uploads/${file.filename}`);
    res.status(201).json({ success: true, data: { urls } });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const product = await productService.createProduct(req.body, req.user, req.ip);
    res.status(201).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const product = await productService.updateProduct(Number(req.params.id), req.body, req.user, req.ip);
    res.json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const result = await productService.deleteProduct(Number(req.params.id), req.user, req.ip);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
