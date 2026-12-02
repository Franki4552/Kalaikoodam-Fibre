const { getDb } = require('../database/dbAdapter');

const orderRepository = {
  async countOrdersOnPrefix(prefix, db = getDb()) {
    const row = await db.get(
      `SELECT COUNT(*) AS count FROM orders WHERE order_number LIKE ?`,
      [`${prefix}%`]
    );
    return Number(row?.count || 0);
  },

  async createOrder(orderData, db = getDb()) {
    const id = await db.insert(
      `INSERT INTO orders (
        order_number, invoice_number, transaction_number, user_id, customer_username,
        subtotal_amount, gst_amount, discount_amount, total_amount, total_cost, total_profit,
        payment_method, payment_status, payment_reference, order_status, shipping_notes,
        paid_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderData.order_number,
        orderData.invoice_number,
        orderData.transaction_number,
        orderData.user_id,
        orderData.customer_username,
        orderData.subtotal_amount,
        orderData.gst_amount,
        orderData.discount_amount,
        orderData.total_amount,
        orderData.total_cost,
        orderData.total_profit,
        orderData.payment_method,
        orderData.payment_status,
        orderData.payment_reference ?? null,
        orderData.order_status,
        orderData.shipping_notes ?? null,
        orderData.paid_at ?? null,
        orderData.created_at,
        orderData.updated_at,
      ]
    );
    return id;
  },

  async createOrderItem(item, db = getDb()) {
    return db.insert(
      `INSERT INTO order_items (
        order_id, product_id, product_name, sku, category_name,
        quantity, unit_price, unit_cost, gst_percentage, gst_amount, line_total, line_profit
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        item.order_id,
        item.product_id,
        item.product_name,
        item.sku ?? null,
        item.category_name ?? null,
        item.quantity,
        item.unit_price,
        item.unit_cost,
        item.gst_percentage,
        item.gst_amount,
        item.line_total,
        item.line_profit,
      ]
    );
  },

  async findByIdWithItems(orderId, db = getDb()) {
    const order = await db.get(`SELECT * FROM orders WHERE id = ?`, [Number(orderId)]);
    if (!order) return null;
    const items = await db.query(`SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC`, [order.id]);
    return { ...order, items };
  },

  async listOrders({ userId = null, paymentStatus = null, orderStatus = null, limit = 100 } = {}, db = getDb()) {
    const conditions = [];
    const params = [];
    if (userId) {
      conditions.push(`o.user_id = ?`);
      params.push(Number(userId));
    }
    if (paymentStatus) {
      conditions.push(`o.payment_status = ?`);
      params.push(paymentStatus);
    }
    if (orderStatus) {
      conditions.push(`o.order_status = ?`);
      params.push(orderStatus);
    }
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(Number(limit) || 100);

    const orders = await db.query(
      `SELECT o.* FROM orders o ${whereClause} ORDER BY o.id DESC LIMIT ?`,
      params
    );

    if (orders.length === 0) return [];

    const orderIds = orders.map((o) => o.id);
    const placeholders = orderIds.map(() => '?').join(',');
    const items = await db.query(
      `SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id ASC`,
      orderIds
    );

    const itemsByOrder = {};
    for (const item of items) {
      if (!itemsByOrder[item.order_id]) itemsByOrder[item.order_id] = [];
      itemsByOrder[item.order_id].push(item);
    }

    return orders.map((order) => ({
      ...order,
      items: itemsByOrder[order.id] || [],
    }));
  },

  async updateOrderStatus(orderId, { orderStatus, paymentStatus, paymentReference, paidAt }, db = getDb()) {
    const now = new Date().toISOString();
    const fields = ['updated_at = ?'];
    const params = [now];
    if (orderStatus) {
      fields.push('order_status = ?');
      params.push(orderStatus);
    }
    if (paymentStatus) {
      fields.push('payment_status = ?');
      params.push(paymentStatus);
    }
    if (paymentReference !== undefined) {
      fields.push('payment_reference = ?');
      params.push(paymentReference);
    }
    if (paidAt !== undefined) {
      fields.push('paid_at = ?');
      params.push(paidAt);
    }
    params.push(Number(orderId));
    await db.run(`UPDATE orders SET ${fields.join(', ')} WHERE id = ?`, params);
    return this.findByIdWithItems(orderId, db);
  },
};

module.exports = orderRepository;
