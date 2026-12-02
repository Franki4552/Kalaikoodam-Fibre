const { getDb } = require('../database/dbAdapter');

const stockRepository = {
  async recordMovement(
    {
      productId,
      changeType,
      quantityDelta,
      previousQuantity,
      newQuantity,
      reason = null,
      referenceType = 'MANUAL',
      referenceId = null,
      performedBy = null,
    },
    db = getDb()
  ) {
    const now = new Date().toISOString();
    const id = await db.insert(
      `INSERT INTO stock_movements (
        product_id, change_type, quantity_delta, previous_quantity, new_quantity,
        reason, reference_type, reference_id, performed_by, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        productId,
        changeType,
        quantityDelta,
        previousQuantity,
        newQuantity,
        reason,
        referenceType,
        referenceId,
        performedBy,
        now,
      ]
    );
    return db.get(`SELECT * FROM stock_movements WHERE id = ?`, [id]);
  },

  async listHistory({ productId = null, limit = 100 } = {}, db = getDb()) {
    const conditions = [];
    const params = [];
    if (productId) {
      conditions.push(`sm.product_id = ?`);
      params.push(Number(productId));
    }
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(Number(limit) || 100);

    return db.query(
      `SELECT sm.*, p.name AS product_name, p.sku AS product_sku, u.username AS performed_by_username
       FROM stock_movements sm
       LEFT JOIN products p ON p.id = sm.product_id
       LEFT JOIN users u ON u.id = sm.performed_by
       ${whereClause}
       ORDER BY sm.id DESC
       LIMIT ?`,
      params
    );
  },
};

module.exports = stockRepository;
