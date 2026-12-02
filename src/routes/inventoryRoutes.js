const express = require('express');
const inventoryService = require('../services/inventoryService');
const { authenticate, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate, requireAdmin);

router.get('/history', async (req, res, next) => {
  try {
    const history = await inventoryService.getStockHistory({
      productId: req.query.productId || null,
      limit: req.query.limit || 100,
    });
    res.json({ success: true, data: history });
  } catch (err) {
    next(err);
  }
});

router.post('/:productId/adjust', async (req, res, next) => {
  try {
    const result = await inventoryService.adjustStock(
      {
        productId: Number(req.params.productId),
        action: req.body.action,
        quantity: req.body.quantity,
        reason: req.body.reason,
      },
      req.user,
      req.ip
    );
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
