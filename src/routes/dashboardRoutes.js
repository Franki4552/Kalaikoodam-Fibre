const express = require('express');
const reportService = require('../services/reportService');
const { authenticate, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate, requireAdmin);

router.get('/admin', async (_req, res, next) => {
  try {
    const data = await reportService.getAdminDashboard();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
