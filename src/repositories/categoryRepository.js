const { getDb } = require('../database/dbAdapter');

const categoryRepository = {
  async listAll(includeInactive = false, db = getDb()) {
    const whereClause = includeInactive ? '' : 'WHERE c.is_active = 1';
    return db.query(
      `SELECT c.*,
        (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = 1) AS product_count
       FROM categories c
       ${whereClause}
       ORDER BY c.name ASC`
    );
  },

  async findById(id, db = getDb()) {
    return db.get(`SELECT * FROM categories WHERE id = ?`, [id]);
  },

  async findByName(name, db = getDb()) {
    return db.get(`SELECT * FROM categories WHERE LOWER(name) = LOWER(?)`, [String(name).trim()]);
  },

  async create({ name, slug, description = null }, db = getDb()) {
    const now = new Date().toISOString();
    const id = await db.insert(
      `INSERT INTO categories (name, slug, description, is_active, created_at, updated_at)
       VALUES (?, ?, ?, 1, ?, ?)`,
      [name.trim(), slug, description, now, now]
    );
    return this.findById(id, db);
  },

  async update(id, { name, slug, description, is_active }, db = getDb()) {
    const now = new Date().toISOString();
    await db.run(
      `UPDATE categories SET name = ?, slug = ?, description = ?, is_active = ?, updated_at = ? WHERE id = ?`,
      [name.trim(), slug, description ?? null, is_active ? 1 : 0, now, id]
    );
    return this.findById(id, db);
  },

  async remove(id, db = getDb()) {
    await db.run(`UPDATE products SET category_id = NULL WHERE category_id = ?`, [id]);
    return db.run(`DELETE FROM categories WHERE id = ?`, [id]);
  },
};

module.exports = categoryRepository;
