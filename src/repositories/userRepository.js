const { getDb } = require('../database/dbAdapter');

const userRepository = {
  async findByUsernameAndRole(username, role, db = getDb()) {
    return db.get(
      `SELECT * FROM users WHERE LOWER(username) = LOWER(?) AND role = ? AND is_active = 1`,
      [String(username).trim(), role]
    );
  },

  async findById(id, db = getDb()) {
    return db.get(`SELECT * FROM users WHERE id = ?`, [id]);
  },

  async findAdminByEmail(email, db = getDb()) {
    return db.get(
      `SELECT * FROM users WHERE LOWER(email) = LOWER(?) AND role = 'ADMIN' AND is_active = 1`,
      [String(email).trim()]
    );
  },

  async listByRole(role, db = getDb()) {
    return db.query(
      `SELECT id, username, role, email, full_name, phone, is_active, created_at, updated_at
       FROM users WHERE role = ? ORDER BY id ASC`,
      [role]
    );
  },

  async listAll(db = getDb()) {
    return db.query(
      `SELECT id, username, role, email, full_name, phone, is_active, created_at, updated_at
       FROM users ORDER BY role ASC, id ASC`
    );
  },

  async create({ username, passwordHash, role, email = null, fullName = null, phone = null }, db = getDb()) {
    const now = new Date().toISOString();
    const id = await db.insert(
      `INSERT INTO users (username, password_hash, role, email, full_name, phone, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      [username.trim(), passwordHash, role, email, fullName, phone, now, now]
    );
    return this.findById(id, db);
  },

  async updateUsername(id, username, db = getDb()) {
    const now = new Date().toISOString();
    await db.run(`UPDATE users SET username = ?, updated_at = ? WHERE id = ?`, [username.trim(), now, id]);
    return this.findById(id, db);
  },

  async updatePassword(id, passwordHash, db = getDb()) {
    const now = new Date().toISOString();
    await db.run(`UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`, [passwordHash, now, id]);
  },

  async updateProfile(id, { fullName, email, phone }, db = getDb()) {
    const now = new Date().toISOString();
    await db.run(
      `UPDATE users SET full_name = ?, email = ?, phone = ?, updated_at = ? WHERE id = ?`,
      [fullName || null, email || null, phone || null, now, id]
    );
    return this.findById(id, db);
  },
};

module.exports = userRepository;
