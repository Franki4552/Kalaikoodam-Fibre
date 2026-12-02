const { getDb } = require('../database/dbAdapter');

function formatProduct(row) {
  if (!row) return null;
  let gallery = [];
  if (row.gallery_images) {
    try {
      const parsed = JSON.parse(row.gallery_images);
      gallery = Array.isArray(parsed) ? parsed : [];
    } catch {
      gallery = [];
    }
  }
  const threshold = Number(row.low_stock_threshold ?? 5);
  const qty = Number(row.stock_quantity ?? 0);
  let stockStatus = 'IN STOCK';
  if (qty <= 0) stockStatus = 'OUT OF STOCK';
  else if (qty <= threshold) stockStatus = 'LOW STOCK';

  return {
    ...row,
    selling_price: Number(row.selling_price),
    cost_price: row.cost_price !== null && row.cost_price !== undefined ? Number(row.cost_price) : null,
    gst_percentage: row.gst_percentage !== null && row.gst_percentage !== undefined ? Number(row.gst_percentage) : null,
    stock_quantity: qty,
    low_stock_threshold: threshold,
    gallery_images: gallery,
    stock_status: stockStatus,
    is_out_of_stock: qty <= 0,
    is_low_stock: qty > 0 && qty <= threshold,
  };
}

const productRepository = {
  async list(filters = {}, db = getDb()) {
    const conditions = ['p.is_active = 1'];
    const params = [];

    if (filters.q && String(filters.q).trim()) {
      const term = `%${String(filters.q).trim().toLowerCase()}%`;
      conditions.push(`(
        LOWER(p.name) LIKE ? OR
        LOWER(COALESCE(p.brand, '')) LIKE ? OR
        LOWER(COALESCE(p.sku, '')) LIKE ? OR
        LOWER(COALESCE(p.barcode, '')) LIKE ? OR
        LOWER(COALESCE(p.description, '')) LIKE ? OR
        LOWER(COALESCE(c.name, '')) LIKE ?
      )`);
      params.push(term, term, term, term, term, term);
    }

    if (filters.categoryId) {
      conditions.push(`p.category_id = ?`);
      params.push(Number(filters.categoryId));
    }

    if (filters.minPrice !== undefined && filters.minPrice !== '' && filters.minPrice !== null) {
      conditions.push(`p.selling_price >= ?`);
      params.push(Number(filters.minPrice));
    }

    if (filters.maxPrice !== undefined && filters.maxPrice !== '' && filters.maxPrice !== null) {
      conditions.push(`p.selling_price <= ?`);
      params.push(Number(filters.maxPrice));
    }

    if (filters.stockStatus === 'out_of_stock') {
      conditions.push(`p.stock_quantity <= 0`);
    } else if (filters.stockStatus === 'low_stock') {
      conditions.push(`p.stock_quantity > 0 AND p.stock_quantity <= p.low_stock_threshold`);
    } else if (filters.stockStatus === 'in_stock') {
      conditions.push(`p.stock_quantity > 0`);
    }

    let orderBy = 'p.id DESC';
    switch (filters.sort) {
      case 'price_asc':
        orderBy = 'p.selling_price ASC, p.id DESC';
        break;
      case 'price_desc':
        orderBy = 'p.selling_price DESC, p.id DESC';
        break;
      case 'name_asc':
        orderBy = 'LOWER(p.name) ASC';
        break;
      case 'stock_asc':
        orderBy = 'p.stock_quantity ASC, p.id DESC';
        break;
      case 'stock_desc':
        orderBy = 'p.stock_quantity DESC, p.id DESC';
        break;
      case 'oldest':
        orderBy = 'p.id ASC';
        break;
      case 'newest':
      default:
        orderBy = 'p.id DESC';
        break;
    }

    const rows = await db.query(
      `SELECT p.*, c.name AS category_name
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY ${orderBy}`,
      params
    );

    return rows.map(formatProduct);
  },

  async findById(id, db = getDb()) {
    const row = await db.get(
      `SELECT p.*, c.name AS category_name
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.id = ? AND p.is_active = 1`,
      [Number(id)]
    );
    return formatProduct(row);
  },

  async findBySku(sku, db = getDb()) {
    if (!sku) return null;
    const row = await db.get(`SELECT * FROM products WHERE LOWER(sku) = LOWER(?) AND is_active = 1`, [sku]);
    return formatProduct(row);
  },

  async create(data, db = getDb()) {
    const now = new Date().toISOString();
    const id = await db.insert(
      `INSERT INTO products (
        name, selling_price, stock_quantity, image_url, gallery_images,
        category_id, description, brand, sku, barcode, qr_code,
        cost_price, supplier_name, gst_percentage, weight, size, color,
        notes, low_stock_threshold, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      [
        data.name,
        data.selling_price,
        data.stock_quantity,
        data.image_url ?? null,
        data.gallery_images ?? '[]',
        data.category_id ?? null,
        data.description ?? null,
        data.brand ?? null,
        data.sku ?? null,
        data.barcode ?? null,
        data.qr_code ?? null,
        data.cost_price ?? null,
        data.supplier_name ?? null,
        data.gst_percentage ?? null,
        data.weight ?? null,
        data.size ?? null,
        data.color ?? null,
        data.notes ?? null,
        data.low_stock_threshold ?? 5,
        now,
        now,
      ]
    );
    return this.findById(id, db);
  },

  async update(id, data, db = getDb()) {
    const now = new Date().toISOString();
    const fields = [];
    const params = [];

    const allowedKeys = [
      'name',
      'selling_price',
      'stock_quantity',
      'image_url',
      'gallery_images',
      'category_id',
      'description',
      'brand',
      'sku',
      'barcode',
      'qr_code',
      'cost_price',
      'supplier_name',
      'gst_percentage',
      'weight',
      'size',
      'color',
      'notes',
      'low_stock_threshold',
    ];

    for (const key of allowedKeys) {
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        fields.push(`${key} = ?`);
        params.push(data[key] === undefined ? null : data[key]);
      }
    }

    if (fields.length === 0) {
      return this.findById(id, db);
    }

    fields.push('updated_at = ?');
    params.push(now, Number(id));

    await db.run(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`, params);
    return this.findById(id, db);
  },

  async updateStockQuantity(id, newQty, db = getDb()) {
    const now = new Date().toISOString();
    await db.run(`UPDATE products SET stock_quantity = ?, updated_at = ? WHERE id = ?`, [
      newQty,
      now,
      Number(id),
    ]);
    return this.findById(id, db);
  },

  async remove(id, db = getDb()) {
    return db.run(`DELETE FROM products WHERE id = ?`, [Number(id)]);
  },
};

module.exports = {
  productRepository,
  formatProduct,
};
