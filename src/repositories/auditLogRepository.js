const { getDb } = require('../database/dbAdapter');

const auditLogRepository = {
  async create({ userId = null, username = null, role = null, action, entityType = null, entityId = null, details = null, ipAddress = null }, db = getDb()) {
    const now = new Date().toISOString();
    const serialized = details ? JSON.stringify(details) : null;
    await db.insert(
      `INSERT INTO audit_logs (user_id, username, role, action, entity_type, entity_id, details, ip_address, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, username, role, action, entityType, entityId ? String(entityId) : null, serialized, ipAddress, now]
    );
  },

  async listRecent(limit = 50, db = getDb()) {
    const rows = await db.query(
      `SELECT * FROM audit_logs ORDER BY id DESC LIMIT ?`,
      [Number(limit) || 50]
    );
    return rows.map((row) => ({
      ...row,
      details: row.details ? JSON.parse(row.details) : null,
    }));
  },
};

module.exports = auditLogRepository;
