const { getDb } = require('../database/dbAdapter');

const passwordResetRepository = {
  async invalidatePendingForUser(userId, db = getDb()) {
    const now = new Date().toISOString();
    await db.run(
      `UPDATE password_resets SET used_at = ? WHERE user_id = ? AND used_at IS NULL`,
      [now, userId]
    );
  },

  async create({ userId, email, otpHash, resetTokenHash, expiresAt }, db = getDb()) {
    const now = new Date().toISOString();
    const id = await db.insert(
      `INSERT INTO password_resets (user_id, email, otp_hash, reset_token_hash, expires_at, attempts, created_at)
       VALUES (?, ?, ?, ?, ?, 0, ?)`,
      [userId, email, otpHash, resetTokenHash, expiresAt, now]
    );
    return db.get(`SELECT * FROM password_resets WHERE id = ?`, [id]);
  },

  async findLatestActiveByEmail(email, db = getDb()) {
    const now = new Date().toISOString();
    return db.get(
      `SELECT * FROM password_resets
       WHERE LOWER(email) = LOWER(?) AND used_at IS NULL AND expires_at > ?
       ORDER BY id DESC LIMIT 1`,
      [String(email).trim(), now]
    );
  },

  async findActiveByTokenHash(tokenHash, db = getDb()) {
    const now = new Date().toISOString();
    return db.get(
      `SELECT * FROM password_resets
       WHERE reset_token_hash = ? AND used_at IS NULL AND expires_at > ?
       ORDER BY id DESC LIMIT 1`,
      [tokenHash, now]
    );
  },

  async incrementAttempts(id, db = getDb()) {
    await db.run(`UPDATE password_resets SET attempts = attempts + 1 WHERE id = ?`, [id]);
  },

  async markUsed(id, db = getDb()) {
    const now = new Date().toISOString();
    await db.run(`UPDATE password_resets SET used_at = ? WHERE id = ?`, [now, id]);
  },
};

module.exports = passwordResetRepository;
