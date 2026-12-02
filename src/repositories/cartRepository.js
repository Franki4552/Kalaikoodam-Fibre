const { getDb } = require('../database/dbAdapter');

const cartRepository = {
  async listByUser(userId, db = getDb()) {
    return db.query(
      `SELECT ci.id, ci.user_id, ci.product_id, ci.quantity, ci.created_at, ci.updated_at,
        p.name AS product_name, p.selling_price, p.stock_quantity, p.image_url,
        p.gst_percentage, p.cost_price, p.sku, c.name AS category_name
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE ci.user_id = ? AND p.is_active = 1
       ORDER BY ci.id DESC`,
      [userId]
    );
  },

  async findItem(userId, productId, db = getDb()) {
    return db.get(`SELECT * FROM cart_items WHERE user_id = ? AND product_id = ?`, [userId, productId]);
  },

  async upsertItem(userId, productId, quantity, db = getDb()) {
    const now = new Date().toISOString();
    const existing = await this.findItem(userId, productId, db);
    if (existing) {
      await db.run(
        `UPDATE cart_items SET quantity = ?, updated_at = ? WHERE id = ?`,
        [quantity, now, existing.id]
      );
      return existing.id;
    }
    return db.insert(
      `INSERT INTO cart_items (user_id, product_id, quantity, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, productId, quantity, now, now]
    );
  },

  async removeItem(userId, productId, db = getDb()) {
    return db.run(`DELETE FROM cart_items WHERE user_id = ? AND product_id = ?`, [userId, productId]);
  },

  async clearUserCart(userId, db = getDb()) {
    return db.run(`DELETE FROM cart_items WHERE user_id = ?`, [userId]);
  },
};

module.exports = cartRepository;
