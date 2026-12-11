const { ROLES, STOCK_CHANGE_TYPES } = require('../domain/constants');
const { hashPassword } = require('../utils/crypto');

function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function seedDatabase(db) {
  const now = new Date().toISOString();

  // 1. Seed Default ADMIN and Default USER (only if no ADMIN / USER exist yet)
  const adminCountRow = await db.get(`SELECT COUNT(*) AS count FROM users WHERE role = ?`, [ROLES.ADMIN]);
  if (!adminCountRow || adminCountRow.count === 0) {
    const adminHash = await hashPassword('Airah@2025');
    await db.insert(
      `INSERT INTO users (username, password_hash, role, email, full_name, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 1, ?, ?)`,
      ['Kalaikoodam', adminHash, ROLES.ADMIN, 'francis641402@gmail.com', 'Kalaikoodam Admin', now, now]
    );
  }

  const userCountRow = await db.get(`SELECT COUNT(*) AS count FROM users WHERE role = ?`, [ROLES.USER]);
  if (!userCountRow || userCountRow.count === 0) {
    const userHash = await hashPassword('Kalaikoodam@123');
    await db.insert(
      `INSERT INTO users (username, password_hash, role, email, full_name, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 1, ?, ?)`,
      ['Kalaikoodam', userHash, ROLES.USER, null, 'Kalaikoodam Customer', now, now]
    );
  }

  const leninUser = await db.get(`SELECT id FROM users WHERE LOWER(username) = LOWER(?) AND role = ?`, ['Lenin', ROLES.USER]);
  if (!leninUser || userCountRow.count === 1) {
    const leninHash = await hashPassword('Lenin@123');
    await db.insert(
      `INSERT INTO users (username, password_hash, role, email, full_name, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 1, ?, ?)`,
      ['Lenin', leninHash, ROLES.USER, null, 'Kalaikoodam Customer', now, now]
    );
  }

  // 2. Seed Default Categories (idempotent)
  const defaultCategories = [
    { name: 'Fibre Products', description: 'Fibre reinforced products, sheets, domes, and moulded structures' },
    { name: 'Networking', description: 'Optical fibre cables, patch cords, routers, and ONT units' },
    { name: 'Cable Accessories', description: 'Splicing sleeves, enclosures, connectors, and clamps' },
    { name: 'Tools', description: 'Cleavers, strippers, fusion splicer accessories, and hand tools' },
    { name: 'Electronics', description: 'Media converters, power adapters, and network switches' },
    { name: 'Others', description: 'General hardware and miscellaneous items' },
  ];

  for (const cat of defaultCategories) {
    const existing = await db.get(`SELECT id FROM categories WHERE name = ?`, [cat.name]);
    if (!existing) {
      await db.insert(
        `INSERT INTO categories (name, slug, description, is_active, created_at, updated_at)
         VALUES (?, ?, ?, 1, ?, ?)`,
        [cat.name, slugify(cat.name), cat.description, now, now]
      );
    }
  }

  // 3. Seed Starter Products if catalog is empty (so first-run dashboard & storefront look vibrant)
  const productCountRow = await db.get(`SELECT COUNT(*) AS count FROM products`);
  if (!productCountRow || productCountRow.count === 0) {
    const categories = await db.query(`SELECT id, name FROM categories`);
    const catByName = Object.fromEntries(categories.map((c) => [c.name, c.id]));

    const starterProducts = [
      {
        name: 'FRP Corrugated Roofing Sheet (8ft)',
        selling_price: 1450,
        stock_quantity: 25,
        category_id: catByName['Fibre Products'] || null,
        brand: 'Kalaikoodam',
        sku: 'KF-FRP-8FT',
        cost_price: 1020,
        gst_percentage: 18,
        color: 'Translucent Blue',
        size: '8 ft x 3.5 ft',
        weight: '6.2 kg',
        description: 'UV-stabilized high-strength fibreglass reinforced roofing sheet ideal for skylights and industrial sheds.',
      },
      {
        name: 'Single Mode Optical Fibre Patch Cord 3M',
        selling_price: 220,
        stock_quantity: 60,
        category_id: catByName['Networking'] || null,
        brand: 'Kalaikoodam',
        sku: 'KF-NET-SC3M',
        cost_price: 135,
        gst_percentage: 18,
        color: 'Yellow',
        size: '3 Meters (SC/APC)',
        description: 'Low insertion-loss single-mode simplex fibre optic patch cord for FTTH deployments.',
      },
      {
        name: 'Fibre Optic Splice Closure 24-Core',
        selling_price: 980,
        stock_quantity: 4,
        category_id: catByName['Cable Accessories'] || null,
        brand: 'Kalaikoodam',
        sku: 'KF-ACC-SC24',
        cost_price: 690,
        gst_percentage: 18,
        color: 'Black',
        description: 'IP68 weatherproof dome splice enclosure with 24-core tray for outdoor aerial and underground runs.',
      },
      {
        name: 'Precision Fibre Cleaver & Stripper Kit',
        selling_price: 3490,
        stock_quantity: 8,
        category_id: catByName['Tools'] || null,
        brand: 'Kalaikoodam Pro',
        sku: 'KF-TLS-CLV1',
        cost_price: 2500,
        gst_percentage: 18,
        description: 'High-precision blade cleaver with 3-hole jacket stripper and carrying pouch.',
      },
      {
        name: 'Gigabit Dual-Port Fibre Media Converter',
        selling_price: 1850,
        stock_quantity: 0,
        category_id: catByName['Electronics'] || null,
        brand: 'Kalaikoodam Tech',
        sku: 'KF-ELC-MC1G',
        cost_price: 1320,
        gst_percentage: 18,
        description: '10/100/1000Mbps Ethernet to SFP single-mode optical media converter with external 5V adapter.',
      },
      {
        name: 'Moulded Fibre Designer Planter Pot',
        selling_price: 890,
        stock_quantity: 14,
        category_id: catByName['Fibre Products'] || null,
        brand: 'Kalaikoodam Craft',
        sku: 'KF-FRP-POT1',
        cost_price: 540,
        gst_percentage: 12,
        color: 'Terracotta Matte',
        size: '16 inch',
        description: 'Lightweight, crack-resistant hand-laid FRP designer planter suitable for indoor & outdoor landscaping.',
      },
      {
        name: 'Francis',
        selling_price: 5,
        stock_quantity: 4,
        category_id: null,
      },
    ];

    for (const item of starterProducts) {
      const productId = await db.insert(
        `INSERT INTO products (
          name, selling_price, stock_quantity, category_id, brand, sku,
          cost_price, gst_percentage, color, size, weight, description,
          low_stock_threshold, is_active, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 5, 1, ?, ?)`,
        [
          item.name,
          item.selling_price,
          item.stock_quantity,
          item.category_id ?? null,
          item.brand || null,
          item.sku || null,
          item.cost_price ?? null,
          item.gst_percentage ?? null,
          item.color || null,
          item.size || null,
          item.weight || null,
          item.description || null,
          now,
          now,
        ]
      );

      if (item.stock_quantity > 0) {
        await db.insert(
          `INSERT INTO stock_movements (
            product_id, change_type, quantity_delta, previous_quantity, new_quantity,
            reason, reference_type, reference_id, created_at
          ) VALUES (?, ?, ?, 0, ?, ?, 'SYSTEM', 'SEED', ?)`,
          [productId, STOCK_CHANGE_TYPES.INITIAL, item.stock_quantity, item.stock_quantity, 'Initial catalog stock', now]
        );
      }
    }
  }

  const francisProduct = await db.get(`SELECT id FROM products WHERE LOWER(name) = LOWER(?)`, ['Francis']);
  if (!francisProduct) {
    const productId = await db.insert(
      `INSERT INTO products (
        name, selling_price, stock_quantity, low_stock_threshold, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, 5, 1, ?, ?)`,
      ['Francis', 5, 4, now, now]
    );

    await db.insert(
      `INSERT INTO stock_movements (
        product_id, change_type, quantity_delta, previous_quantity, new_quantity,
        reason, reference_type, reference_id, created_at
      ) VALUES (?, ?, ?, 0, ?, ?, 'SYSTEM', 'SEED', ?)`,
      [productId, STOCK_CHANGE_TYPES.INITIAL, 4, 4, 'Initial catalog stock', now]
    );
  }
}

module.exports = {
  seedDatabase,
  slugify,
};
