const { getDb } = require('../database/dbAdapter');

const reportRepository = {
  async getAllActiveProducts(db = getDb()) {
    return db.query(
      `SELECT p.*, c.name AS category_name
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.is_active = 1
       ORDER BY p.id DESC`
    );
  },

  async getOrdersInRange(startIso, endIso, db = getDb()) {
    const orders = await db.query(
      `SELECT * FROM orders
       WHERE created_at >= ? AND created_at <= ? AND order_status != 'CANCELLED'
       ORDER BY created_at DESC`,
      [startIso, endIso]
    );
    if (orders.length === 0) return [];
    const ids = orders.map((o) => o.id);
    const placeholders = ids.map(() => '?').join(',');
    const items = await db.query(
      `SELECT * FROM order_items WHERE order_id IN (${placeholders})`,
      ids
    );
    const map = {};
    for (const item of items) {
      if (!map[item.order_id]) map[item.order_id] = [];
      map[item.order_id].push(item);
    }
    return orders.map((o) => ({ ...o, items: map[o.id] || [] }));
  },

  async getAllNonCancelledOrders(db = getDb()) {
    return db.query(
      `SELECT * FROM orders WHERE order_status != 'CANCELLED' ORDER BY created_at DESC`
    );
  },

  async getOrderItemsWithOrders(startIso = null, endIso = null, db = getDb()) {
    const conditions = [`o.order_status != 'CANCELLED'`];
    const params = [];
    if (startIso) {
      conditions.push(`o.created_at >= ?`);
      params.push(startIso);
    }
    if (endIso) {
      conditions.push(`o.created_at <= ?`);
      params.push(endIso);
    }
    return db.query(
      `SELECT oi.*, o.order_number, o.invoice_number, o.customer_username,
        o.payment_method, o.payment_status, o.created_at AS order_date
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY o.created_at DESC`,
      params
    );
  },
};

module.exports = reportRepository;
