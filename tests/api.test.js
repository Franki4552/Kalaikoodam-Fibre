const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { SqliteAdapter } = require('../src/database/sqliteConnection');
const { setDb } = require('../src/database/dbAdapter');
const { runMigrations } = require('../src/database/migrations/001_initial_schema');
const { seedDatabase } = require('../src/database/seed');
const { createApp } = require('../src/app');
const config = require('../src/config/env');

let server;
let baseUrl;
let db;
let adminToken;
let userToken;

async function req(method, endpoint, { token = null, body = null } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== null) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined,
  });
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const json = await res.json();
    return { status: res.status, headers: res.headers, json };
  }
  const buffer = Buffer.from(await res.arrayBuffer());
  return { status: res.status, headers: res.headers, buffer };
}

test.before(async () => {
  db = new SqliteAdapter(':memory:');
  setDb(db);
  await runMigrations(db);
  await seedDatabase(db);

  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (db) {
    await db.close();
  }
});

test('1. Health & Role-Based Login (Admin + User with shared username Kalaikoodam)', async () => {
  const health = await req('GET', '/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.json.success, true);

  // Wrong role rejected
  const badRole = await req('POST', '/api/auth/login', {
    body: { username: 'Kalaikoodam', password: 'Airah@2025', role: 'USER' },
  });
  assert.equal(badRole.status, 401);

  // Default Admin login
  const adminRes = await req('POST', '/api/auth/login', {
    body: { username: 'Kalaikoodam', password: 'Airah@2025', role: 'ADMIN', rememberMe: true },
  });
  assert.equal(adminRes.status, 200);
  assert.equal(adminRes.json.data.user.role, 'ADMIN');
  adminToken = adminRes.json.data.token;

  // Default User login
  const userRes = await req('POST', '/api/auth/login', {
    body: { username: 'Kalaikoodam', password: 'Kalaikoodam@123', role: 'USER', rememberMe: false },
  });
  assert.equal(userRes.status, 200);
  assert.equal(userRes.json.data.user.role, 'USER');
  userToken = userRes.json.data.token;
});

test('2. Product validation: only Name, Selling Price, Available Quantity mandatory; optional fields can be blank', async () => {
  // Missing mandatory field should fail
  const invalid = await req('POST', '/api/products', {
    token: adminToken,
    body: { name: 'Incomplete Product' },
  });
  assert.equal(invalid.status, 400);

  // Create two products with all optional fields empty string or omitted
  const minimal1 = await req('POST', '/api/products', {
    token: adminToken,
    body: {
      name: 'Minimal Fibre Rod',
      selling_price: 500,
      stock_quantity: 10,
      sku: '',
      brand: '',
      cost_price: '',
      gst_percentage: '',
      supplier_name: '',
      description: '',
    },
  });
  assert.equal(minimal1.status, 201);
  assert.equal(minimal1.json.data.name, 'Minimal Fibre Rod');
  assert.equal(minimal1.json.data.sku, null);

  const minimal2 = await req('POST', '/api/products', {
    token: adminToken,
    body: {
      name: 'Minimal Fibre Washer',
      selling_price: 45,
      stock_quantity: 20,
      sku: '',
    },
  });
  assert.equal(minimal2.status, 201);
});

test('3. Admin is strictly blocked from Cart and Checkout', async () => {
  const productsRes = await req('GET', '/api/products', { token: adminToken });
  const prodId = productsRes.json.data[0].id;

  const cartAttempt = await req('POST', '/api/cart/items', {
    token: adminToken,
    body: { productId: prodId, quantity: 1 },
  });
  assert.equal(cartAttempt.status, 403);

  const buyAttempt = await req('POST', '/api/orders/buy-now', {
    token: adminToken,
    body: { productId: prodId, quantity: 1, paymentMethod: 'CASH' },
  });
  assert.equal(buyAttempt.status, 403);
});

test('4. Cart, Checkout, Automatic Stock Decrement (10 - 3 = 7), Out Of Stock enforcement & PDF Invoice', async () => {
  // Find Minimal Fibre Rod (stock 10)
  const listRes = await req('GET', '/api/products?q=Minimal%20Fibre%20Rod', { token: userToken });
  const rod = listRes.json.data[0];
  assert.equal(rod.stock_quantity, 10);

  // User adds 3 to cart
  const addCart = await req('POST', '/api/cart/items', {
    token: userToken,
    body: { productId: rod.id, quantity: 3 },
  });
  assert.equal(addCart.status, 201);
  assert.equal(addCart.json.data.summary.totalAmount, 1500);

  // Checkout via CASH
  const checkout = await req('POST', '/api/orders/checkout', {
    token: userToken,
    body: { paymentMethod: 'CASH' },
  });
  assert.equal(checkout.status, 201);
  const order = checkout.json.data;
  assert.ok(order.order_number.startsWith('KF-ORD-'));
  assert.ok(order.invoice_number.startsWith('KF-INV-'));
  assert.ok(order.transaction_number.startsWith('KF-TXN-'));

  // Verify stock became 7
  const afterBuy = await req('GET', `/api/products/${rod.id}`, { token: userToken });
  assert.equal(afterBuy.json.data.stock_quantity, 7);

  // Buy remaining 7 via Buy Now (UPI with ref -> PAID)
  const buyRemaining = await req('POST', '/api/orders/buy-now', {
    token: userToken,
    body: {
      productId: rod.id,
      quantity: 7,
      paymentMethod: 'UPI',
      paymentReference: 'UPI987654321',
    },
  });
  assert.equal(buyRemaining.status, 201);
  assert.equal(buyRemaining.json.data.payment_status, 'PAID');

  // Verify stock = 0 & OUT OF STOCK
  const zeroCheck = await req('GET', `/api/products/${rod.id}`, { token: userToken });
  assert.equal(zeroCheck.json.data.stock_quantity, 0);
  assert.equal(zeroCheck.json.data.stock_status, 'OUT OF STOCK');

  // Purchase when stock = 0 must fail
  const blockedBuy = await req('POST', '/api/orders/buy-now', {
    token: userToken,
    body: { productId: rod.id, quantity: 1, paymentMethod: 'CASH' },
  });
  assert.equal(blockedBuy.status, 400);

  // Download PDF Invoice
  const invoicePdf = await req('GET', `/api/orders/${order.id}/invoice`, { token: userToken });
  assert.equal(invoicePdf.status, 200);
  assert.ok(invoicePdf.headers.get('content-type').includes('application/pdf'));
  assert.equal(invoicePdf.buffer.subarray(0, 5).toString('ascii'), '%PDF-');
});

test('5. Admin Dashboard & All 12 Reports in PDF, PPTX, and XLSX', async () => {
  const dash = await req('GET', '/api/dashboard/admin', { token: adminToken });
  assert.equal(dash.status, 200);
  assert.ok(dash.json.data.cards.totalProducts >= 6);
  assert.ok(dash.json.data.cards.revenue >= 5000);

  const catalog = await req('GET', '/api/reports/catalog', { token: adminToken });
  assert.equal(catalog.status, 200);
  assert.equal(catalog.json.data.length, 12);

  for (const item of catalog.json.data) {
    const jsonRep = await req('GET', `/api/reports/${item.code}`, { token: adminToken });
    assert.equal(jsonRep.status, 200);
    assert.equal(jsonRep.json.data.companyName, 'Kalaikoodam Fibre');

    const pdfRep = await req('GET', `/api/reports/${item.code}/export?format=pdf`, { token: adminToken });
    assert.equal(pdfRep.status, 200);
    assert.equal(pdfRep.buffer.subarray(0, 5).toString('ascii'), '%PDF-');

    const xlsxRep = await req('GET', `/api/reports/${item.code}/export?format=xlsx`, { token: adminToken });
    assert.equal(xlsxRep.status, 200);
    assert.equal(xlsxRep.buffer.subarray(0, 2).toString('ascii'), 'PK');

    const pptRep = await req('GET', `/api/reports/${item.code}/export?format=ppt`, { token: adminToken });
    assert.equal(pptRep.status, 200);
    assert.equal(pptRep.buffer.subarray(0, 2).toString('ascii'), 'PK');
  }
});

test('6. Admin Password Reset via Email OTP & Reset Link + User Credential Management', async () => {
  // Request OTP for francis641402@gmail.com
  const forgot = await req('POST', '/api/auth/forgot-password', {
    body: { email: 'francis641402@gmail.com' },
  });
  assert.equal(forgot.status, 200);

  const outboxPath = path.join(config.logsDir, 'last-reset-email.txt');
  const outboxText = fs.readFileSync(outboxPath, 'utf8');
  const otpMatch = outboxText.match(/Verification OTP:\s*(\d{6})/);
  assert.ok(otpMatch, 'OTP should be written to local dev outbox when SMTP is unconfigured');

  const resetRes = await req('POST', '/api/auth/reset-password', {
    body: {
      email: 'francis641402@gmail.com',
      otp: otpMatch[1],
      newPassword: 'NewAdminPassword@2026',
    },
  });
  assert.equal(resetRes.status, 200);

  // Login with new Admin password
  const relogin = await req('POST', '/api/auth/login', {
    body: { username: 'Kalaikoodam', password: 'NewAdminPassword@2026', role: 'ADMIN' },
  });
  assert.equal(relogin.status, 200);
  const newAdminToken = relogin.json.data.token;

  // Admin changes USER username & password
  const usersRes = await req('GET', '/api/users', { token: newAdminToken });
  const targetUser = usersRes.json.data.find((u) => u.role === 'USER');
  assert.ok(targetUser);

  const renameRes = await req('PATCH', `/api/users/${targetUser.id}/username`, {
    token: newAdminToken,
    body: { username: 'CustomerUpdated' },
  });
  assert.equal(renameRes.status, 200);

  const passRes = await req('PATCH', `/api/users/${targetUser.id}/password`, {
    token: newAdminToken,
    body: { newPassword: 'UserNew@999' },
  });
  assert.equal(passRes.status, 200);

  const userRelogin = await req('POST', '/api/auth/login', {
    body: { username: 'CustomerUpdated', password: 'UserNew@999', role: 'USER' },
  });
  assert.equal(userRelogin.status, 200);
});
