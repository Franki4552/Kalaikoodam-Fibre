const { ROLES } = require('../domain/constants');
const { AppError } = require('../domain/validators');
const userRepository = require('../repositories/userRepository');
const sessionRepository = require('../repositories/sessionRepository');
const auditLogRepository = require('../repositories/auditLogRepository');
const { hashPassword } = require('../utils/crypto');

const userManagementService = {
  async listUsers() {
    return userRepository.listAll();
  },

  async createUser({ username, password, fullName, email, phone }, adminActor, ipAddress = '') {
    if (!username || !String(username).trim()) {
      throw new AppError('Username is required', 400);
    }
    if (!password || String(password).length < 6) {
      throw new AppError('Password must be at least 6 characters', 400);
    }
    const existing = await userRepository.findByUsernameAndRole(username, ROLES.USER);
    if (existing) {
      throw new AppError('A USER account with this username already exists', 409);
    }
    const passwordHash = await hashPassword(password);
    const created = await userRepository.create({
      username: String(username).trim(),
      passwordHash,
      role: ROLES.USER,
      fullName: fullName || null,
      email: email || null,
      phone: phone || null,
    });

    await auditLogRepository.create({
      userId: adminActor.id,
      username: adminActor.username,
      role: adminActor.role,
      action: 'ADMIN_CREATE_USER',
      entityType: 'USER',
      entityId: created.id,
      details: { targetUsername: created.username },
      ipAddress,
    });

    return {
      id: created.id,
      username: created.username,
      role: created.role,
      full_name: created.full_name,
      email: created.email,
      phone: created.phone,
      created_at: created.created_at,
    };
  },

  async changeUserUsername(targetUserId, newUsername, adminActor, ipAddress = '') {
    const clean = String(newUsername || '').trim();
    if (!clean) {
      throw new AppError('New username is required', 400);
    }

    const target = await userRepository.findById(targetUserId);
    if (!target) throw new AppError('User account not found', 404);
    if (target.role !== ROLES.USER) {
      throw new AppError('Only USER role accounts can be modified here', 403);
    }

    const conflict = await userRepository.findByUsernameAndRole(clean, ROLES.USER);
    if (conflict && conflict.id !== target.id) {
      throw new AppError('Another USER account already uses that username', 409);
    }

    const updated = await userRepository.updateUsername(target.id, clean);
    await sessionRepository.revokeAllForUser(target.id);

    await auditLogRepository.create({
      userId: adminActor.id,
      username: adminActor.username,
      role: adminActor.role,
      action: 'ADMIN_CHANGE_USER_USERNAME',
      entityType: 'USER',
      entityId: target.id,
      details: { oldUsername: target.username, newUsername: updated.username },
      ipAddress,
    });

    return {
      id: updated.id,
      username: updated.username,
      role: updated.role,
      updated_at: updated.updated_at,
    };
  },

  async changeUserPassword(targetUserId, newPassword, adminActor, ipAddress = '') {
    if (!newPassword || String(newPassword).length < 6) {
      throw new AppError('New password must be at least 6 characters long', 400);
    }

    const target = await userRepository.findById(targetUserId);
    if (!target) throw new AppError('User account not found', 404);
    if (target.role !== ROLES.USER) {
      throw new AppError('Use Change Own Password or Password Reset to update Admin password', 403);
    }

    const passwordHash = await hashPassword(newPassword);
    await userRepository.updatePassword(target.id, passwordHash);
    await sessionRepository.revokeAllForUser(target.id);

    await auditLogRepository.create({
      userId: adminActor.id,
      username: adminActor.username,
      role: adminActor.role,
      action: 'ADMIN_CHANGE_USER_PASSWORD',
      entityType: 'USER',
      entityId: target.id,
      details: { targetUsername: target.username },
      ipAddress,
    });

    return { message: `Password updated for user "${target.username}"` };
  },

  async listAuditLogs(limit = 100) {
    return auditLogRepository.listRecent(limit);
  },
};

module.exports = userManagementService;
