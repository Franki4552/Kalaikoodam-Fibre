const express = require('express');
const rateLimit = require('express-rate-limit');
const authService = require('../services/authService');
const { authenticate } = require('../middleware/authMiddleware');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many authentication attempts. Please try again shortly.' },
});

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const { username, password, role, rememberMe } = req.body;
    const result = await authService.login({
      username,
      password,
      role,
      rememberMe: Boolean(rememberMe),
      deviceInfo: req.headers['user-agent'] || '',
      ipAddress: req.ip,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, async (req, res) => {
  res.json({
    success: true,
    data: {
      user: req.user,
      sessionId: req.sessionId,
    },
  });
});

router.get('/sessions', authenticate, async (req, res, next) => {
  try {
    const sessions = await authService.getActiveSessions(req.user.id);
    res.json({ success: true, data: sessions });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', authenticate, async (req, res, next) => {
  try {
    await authService.logout({
      sessionId: req.sessionId,
      user: req.user,
      ipAddress: req.ip,
    });
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
});

router.post('/change-password', authenticate, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const result = await authService.changeOwnPassword(
      req.user.id,
      { currentPassword, newPassword },
      req.ip
    );
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

router.post('/forgot-password', authLimiter, async (req, res, next) => {
  try {
    const { email } = req.body;
    const protocol = req.protocol;
    const host = req.get('host');
    const requestOrigin = host ? `${protocol}://${host}` : '';
    const result = await authService.requestAdminPasswordReset({
      email,
      requestOrigin,
      ipAddress: req.ip,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

router.post('/verify-otp', authLimiter, async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    const result = await authService.verifyResetOtp({ email, otp });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

router.post('/reset-password', authLimiter, async (req, res, next) => {
  try {
    const { email, otp, token, newPassword } = req.body;
    const result = await authService.resetAdminPassword({
      email,
      otp,
      token,
      newPassword,
      ipAddress: req.ip,
    });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
