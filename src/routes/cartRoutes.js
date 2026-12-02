const express = require('express');
const cartService = require('../services/cartService');
const { authenticate, requireUser } = require('../middleware/authMiddleware');

const router = express.Router();

// Strictly USER role only — ADMIN is blocked (403)
router.use(authenticate, requireUser);

router.get('/', async (req, res, next) => {
  try {
    const cart = await cartService.getCart(req.user);
    res.json({ success: true, data: cart });
  } catch (err) {
    next(err);
  }
});

router.post('/items', async (req, res, next) => {
  try {
    const cart = await cartService.addToCart(req.user, {
      productId: req.body.productId,
      quantity: req.body.quantity ?? 1,
    });
    res.status(201).json({ success: true, data: cart });
  } catch (err) {
    next(err);
  }
});

router.put('/items/:productId', async (req, res, next) => {
  try {
    const cart = await cartService.updateCartQuantity(
      req.user,
      Number(req.params.productId),
      req.body.quantity
    );
    res.json({ success: true, data: cart });
  } catch (err) {
    next(err);
  }
});

router.delete('/items/:productId', async (req, res, next) => {
  try {
    const cart = await cartService.removeFromCart(req.user, Number(req.params.productId));
    res.json({ success: true, data: cart });
  } catch (err) {
    next(err);
  }
});

router.delete('/', async (req, res, next) => {
  try {
    const cart = await cartService.clearCart(req.user);
    res.json({ success: true, data: cart });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
