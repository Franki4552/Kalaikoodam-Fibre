const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { ROLES } = require('../domain/constants');
const { AppError } = require('../domain/validators');
const userRepository = require('../repositories/userRepository');
const sessionRepository = require('../repositories/sessionRepository');
const passwordResetRepository = require('../repositories/passwordResetRepository');
const auditLogRepository = require('../repositories/auditLogRepository');
const emailService = require('./emailService');
const { getPrimaryLanUrl } = require('../utils/network');
const {
  hashPassword,
  verifyPassword,
  sha256,
  generateNumericOtp,
  generateRandomToken,
  generateUuid,
} = require('../utils/crypto');

function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    role: user.role,
    email: user.email,
    full_name: user.full_name,
    phone: user.phone,
    created_at: user.created_at,
  };
}

const authService = {
  async login({ username, password, role, rememberMe = false, deviceInfo = '', ipAddress = '' }) {
    if (!username || !password) {
      throw new AppError('Username and password are required', 400);
    }

    const normalizedRole = String(role || '').toUpperCase();
    if (normalizedRole !== ROLES.ADMIN && normalizedRole !== ROLES.USER) {
      throw new AppError('Valid login role (ADMIN or USER) is required', 400);
    }

    const user = await userRepository.findByUsernameAndRole(username, normalizedRole);
    if (!user) {
      await auditLogRepository.create({
        username,
        role: normalizedRole,
        action: 'LOGIN_FAILED',
        entityType: 'AUTH',
        details: { reason: 'Account not found for role' },
        ipAddress,
      });
      throw new AppError('Invalid username, password, or role', 401);
    }

    const isValid = await verifyPassword(password, user.password_hash);
    if (!isValid) {
      await auditLogRepository.create({
        userId: user.id,
        username: user.username,
        role: user.role,
        action: 'LOGIN_FAILED',
        entityType: 'AUTH',
        details: { reason: 'Wrong password' },
        ipAddress,
      });
      throw new AppError('Invalid username, password, or role', 401);
    }

    const sessionId = generateUuid();
    const durationMs = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
    const expiresAt = new Date(Date.now() + durationMs).toISOString();

    await sessionRepository.create({
      id: sessionId,
      userId: user.id,
      role: user.role,
      rememberMe: Boolean(rememberMe),
      deviceInfo,
      ipAddress,
      expiresAt,
    });

    const jwtExpiresIn = rememberMe ? config.auth.jwtRememberExpiresIn : config.auth.jwtExpiresIn;
    const token = jwt.sign(
      {
        sub: user.id,
        sid: sessionId,
        username: user.username,
        role: user.role,
      },
      config.auth.jwtSecret,
      { expiresIn: jwtExpiresIn }
    );

    await auditLogRepository.create({
      userId: user.id,
      username: user.username,
      role: user.role,
      action: 'LOGIN_SUCCESS',
      entityType: 'SESSION',
      entityId: sessionId,
      details: { rememberMe: Boolean(rememberMe) },
      ipAddress,
    });

    return {
      token,
      sessionId,
      expiresAt,
      rememberMe: Boolean(rememberMe),
      user: sanitizeUser(user),
    };
  },

  async validateSessionToken(token) {
    let payload;
    try {
      payload = jwt.verify(token, config.auth.jwtSecret);
    } catch {
      throw new AppError('Invalid or expired authentication token', 401);
    }

    const session = await sessionRepository.findById(payload.sid);
    if (!session || session.is_revoked || new Date(session.expires_at).getTime() <= Date.now()) {
      throw new AppError('Session has expired or been logged out', 401);
    }

    const user = await userRepository.findById(payload.sub);
    if (!user || !user.is_active || user.role !== payload.role) {
      throw new AppError('User account unavailable or role mismatch', 401);
    }

    await sessionRepository.touch(session.id);

    return {
      user: sanitizeUser(user),
      sessionId: session.id,
    };
  },

  async logout({ sessionId, user, ipAddress = '' }) {
    if (sessionId) {
      await sessionRepository.revoke(sessionId);
    }
    if (user) {
      await auditLogRepository.create({
        userId: user.id,
        username: user.username,
        role: user.role,
        action: 'LOGOUT',
        entityType: 'SESSION',
        entityId: sessionId,
        ipAddress,
      });
    }
  },

  async getActiveSessions(userId) {
    return sessionRepository.listActiveForUser(userId);
  },

  async changeOwnPassword(userId, { currentPassword, newPassword }, ipAddress = '') {
    if (!currentPassword || !newPassword) {
      throw new AppError('Current password and new password are required', 400);
    }
    if (String(newPassword).length < 6) {
      throw new AppError('New password must be at least 6 characters long', 400);
    }

    const user = await userRepository.findById(userId);
    if (!user) throw new AppError('Account not found', 404);

    const matches = await verifyPassword(currentPassword, user.password_hash);
    if (!matches) {
      throw new AppError('Current password is incorrect', 400);
    }

    const newHash = await hashPassword(newPassword);
    await userRepository.updatePassword(user.id, newHash);

    await auditLogRepository.create({
      userId: user.id,
      username: user.username,
      role: user.role,
      action: 'CHANGE_OWN_PASSWORD',
      entityType: 'USER',
      entityId: user.id,
      ipAddress,
    });

    return { message: 'Password updated successfully' };
  },

  async requestAdminPasswordReset({ email, requestOrigin = '', ipAddress = '' }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) {
      throw new AppError('Recovery email is required', 400);
    }

    const admin = await userRepository.findAdminByEmail(cleanEmail);
    if (!admin) {
      await auditLogRepository.create({
        role: ROLES.ADMIN,
        action: 'PASSWORD_RESET_UNKNOWN_EMAIL',
        entityType: 'AUTH',
        details: { email: cleanEmail },
        ipAddress,
      });
      throw new AppError('No Admin account is associated with that recovery email', 404);
    }

    await passwordResetRepository.invalidatePendingForUser(admin.id);

    const otp = generateNumericOtp(6);
    const rawToken = generateRandomToken(32);
    const expiresMinutes = 15;
    const expiresAt = new Date(Date.now() + expiresMinutes * 60 * 1000).toISOString();

    await passwordResetRepository.create({
      userId: admin.id,
      email: admin.email,
      otpHash: sha256(otp),
      resetTokenHash: sha256(rawToken),
      expiresAt,
    });

    const baseUrl =
      config.appPublicUrl ||
      requestOrigin ||
      getPrimaryLanUrl(config.port);

    const resetLink = `${baseUrl.replace(/\/+$/, '')}/reset-password?token=${rawToken}&email=${encodeURIComponent(admin.email)}`;

    const dispatch = await emailService.sendAdminPasswordResetEmail({
      toEmail: admin.email,
      username: admin.username,
      otp,
      resetLink,
      expiresMinutes,
    });

    await auditLogRepository.create({
      userId: admin.id,
      username: admin.username,
      role: admin.role,
      action: 'PASSWORD_RESET_REQUESTED',
      entityType: 'AUTH',
      details: { email: admin.email, deliveryMode: dispatch.deliveryMode },
      ipAddress,
    });

    return {
      message:
        dispatch.deliveryMode === 'SMTP'
          ? `OTP and password reset link sent to ${admin.email}`
          : `OTP and password reset link generated for ${admin.email}. Since SMTP is not configured in .env yet, check the server console or backend/logs/last-reset-email.txt.`,
      deliveryMode: dispatch.deliveryMode,
      expiresInMinutes: expiresMinutes,
    };
  },

  async verifyResetOtp({ email, otp }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const record = await passwordResetRepository.findLatestActiveByEmail(cleanEmail);
    if (!record) {
      throw new AppError('No active OTP request found or OTP has expired', 400);
    }
    if (record.attempts >= 5) {
      throw new AppError('Maximum OTP attempts exceeded. Please request a new OTP.', 429);
    }
    if (sha256(String(otp || '').trim()) !== record.otp_hash) {
      await passwordResetRepository.incrementAttempts(record.id);
      throw new AppError('Invalid OTP code', 400);
    }
    return { valid: true };
  },

  async resetAdminPassword({ email, otp, token, newPassword, ipAddress = '' }) {
    if (!newPassword || String(newPassword).length < 6) {
      throw new AppError('New password must be at least 6 characters long', 400);
    }

    let record = null;

    if (token) {
      record = await passwordResetRepository.findActiveByTokenHash(sha256(String(token).trim()));
      if (!record) {
        throw new AppError('Reset link is invalid or has expired', 400);
      }
    } else {
      const cleanEmail = String(email || '').trim().toLowerCase();
      if (!cleanEmail || !otp) {
        throw new AppError('Email and OTP (or reset token) are required', 400);
      }
      record = await passwordResetRepository.findLatestActiveByEmail(cleanEmail);
      if (!record) {
        throw new AppError('No active OTP request found or OTP has expired', 400);
      }
      if (record.attempts >= 5) {
        throw new AppError('Maximum OTP attempts exceeded. Please request a new OTP.', 429);
      }
      if (sha256(String(otp).trim()) !== record.otp_hash) {
        await passwordResetRepository.incrementAttempts(record.id);
        throw new AppError('Invalid OTP code', 400);
      }
    }

    const admin = await userRepository.findById(record.user_id);
    if (!admin || admin.role !== ROLES.ADMIN) {
      throw new AppError('Admin account not found', 404);
    }

    const newHash = await hashPassword(newPassword);
    await userRepository.updatePassword(admin.id, newHash);
    await passwordResetRepository.markUsed(record.id);
    await sessionRepository.revokeAllForUser(admin.id);

    await auditLogRepository.create({
      userId: admin.id,
      username: admin.username,
      role: admin.role,
      action: 'ADMIN_PASSWORD_RESET_COMPLETED',
      entityType: 'USER',
      entityId: admin.id,
      details: { method: token ? 'RESET_LINK' : 'EMAIL_OTP' },
      ipAddress,
    });

    return { message: 'Admin password has been reset successfully. Please log in with your new password.' };
  },
};

module.exports = authService;
