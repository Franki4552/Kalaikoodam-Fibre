const express = require('express');
const orderService = require('../services/orderService');
const paymentService = require('../services/paymentService');
const { generateInvoicePdfBuffer } = require('../services/invoiceService');
const { authenticate, requireAdmin, requireUser } = require('../middleware/authMiddleware');
const { ROLES } = require('../domain/constants');

const router = express.Router();

router.get('/payment-options', authenticate, (_req, res) => {
  res.json({ success: true, data: paymentService.getAvailableOptions() });
});

// USER Checkout from Cart (ADMIN blocked via requireUser)
router.post('/checkout', authenticate, requireUser, async (req, res, next) => {
  try {
    const order = await orderService.checkoutFromCart(req.user, req.body, req.ip);
    res.status(201).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
});

// USER Direct Buy Now (ADMIN blocked via requireUser)
router.post('/buy-now', authenticate, requireUser, async (req, res, next) => {
  try {
    const order = await orderService.buyNow(req.user, req.body, req.ip);
    res.status(201).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
});

// List Orders (USER gets own purchase history, ADMIN gets full sales history)
router.get('/', authenticate, async (req, res, next) => {
  try {
    if (req.user.role === ROLES.ADMIN) {
      const orders = await orderService.listAllOrders({
        paymentStatus: req.query.paymentStatus,
        orderStatus: req.query.orderStatus,
        limit: req.query.limit || 200,
      });
      return res.json({ success: true, data: orders });
    }
    const orders = await orderService.listOrdersForUser(req.user.id);
    return res.json({ success: true, data: orders });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const order = await orderService.getOrderForActor(Number(req.params.id), req.user);
    res.json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/invoice', authenticate, async (req, res, next) => {
  try {
    const order = await orderService.getOrderForActor(Number(req.params.id), req.user);
    const pdfBuffer = await generateInvoicePdfBuffer(order);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${order.invoice_number}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
});

// Admin actions on Orders
router.patch('/:id/mark-paid', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const updated = await orderService.markOrderAsPaid(
      Number(req.params.id),
      req.body.paymentReference,
      req.user,
      req.ip
    );
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const updated = await orderService.updateOrderStatus(
      Number(req.params.id),
      req.body.orderStatus,
      req.user,
      req.ip
    );
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
