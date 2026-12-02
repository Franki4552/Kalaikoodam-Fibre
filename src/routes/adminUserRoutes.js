const express = require('express');
const userManagementService = require('../services/userManagementService');
const { authenticate, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate, requireAdmin);

router.get('/', async (_req, res, next) => {
  try {
    const users = await userManagementService.listUsers();
    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const created = await userManagementService.createUser(req.body, req.user, req.ip);
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/username', async (req, res, next) => {
  try {
    const updated = await userManagementService.changeUserUsername(
      Number(req.params.id),
      req.body.username,
      req.user,
      req.ip
    );
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/password', async (req, res, next) => {
  try {
    const result = await userManagementService.changeUserPassword(
      Number(req.params.id),
      req.body.newPassword,
      req.user,
      req.ip
    );
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

router.get('/audit-logs', async (req, res, next) => {
  try {
    const logs = await userManagementService.listAuditLogs(req.query.limit || 100);
    res.json({ success: true, data: logs });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
