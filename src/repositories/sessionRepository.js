const { getDb } = require('../database/dbAdapter');

const sessionRepository = {
  async create({ id, userId, role, rememberMe, deviceInfo, ipAddress, expiresAt }, db = getDb()) {
    const now = new Date().toISOString();
    await db.run(
      `INSERT INTO sessions (id, user_id, role, remember_me, device_info, ip_address, is_revoked, expires_at, created_at, last_seen_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
      [id, userId, role, rememberMe ? 1 : 0, deviceInfo || null, ipAddress || null, expiresAt, now, now]
    );
    return this.findById(id, db);
  },

  async findById(id, db = getDb()) {
    return db.get(`SELECT * FROM sessions WHERE id = ?`, [id]);
  },

  async touch(id, db = getDb()) {
    const now = new Date().toISOString();
    await db.run(`UPDATE sessions SET last_seen_at = ? WHERE id = ?`, [now, id]);
  },

  async revoke(id, db = getDb()) {
    await db.run(`UPDATE sessions SET is_revoked = 1 WHERE id = ?`, [id]);
  },

  async revokeAllForUser(userId, db = getDb()) {
    await db.run(`UPDATE sessions SET is_revoked = 1 WHERE user_id = ?`, [userId]);
  },

  async listActiveForUser(userId, db = getDb()) {
    const now = new Date().toISOString();
    return db.query(
      `SELECT id, role, remember_me, device_info, ip_address, expires_at, created_at, last_seen_at
       FROM sessions WHERE user_id = ? AND is_revoked = 0 AND expires_at > ?
       ORDER BY last_seen_at DESC`,
      [userId, now]
    );
  },
};

module.exports = sessionRepository;
