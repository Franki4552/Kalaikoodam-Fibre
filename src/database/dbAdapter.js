const pg = require('pg');
const config = require('../config/env');
const { SqliteAdapter } = require('./sqliteConnection');

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required (PostgreSQL only)');
}

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

function convertPlaceholdersToPg(sql) {
  let index = 0;
  return sql.replace(/\?/g, () => {
    index += 1;
    return `$${index}`;
  });
}

class PostgresAdapter {
  constructor(connectionString) {
    this.client = 'postgres';
    this.connectionString = connectionString || process.env.DATABASE_URL;
    this.pool = null;
  }

  async _getPool() {
    if (this.pool) return this.pool;
    if (!this.connectionString || this.connectionString === process.env.DATABASE_URL) {
      this.pool = pool;
      return this.pool;
    }
    this.pool = new pg.Pool({
      connectionString: this.connectionString,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
    });
    return this.pool;
  }

  async exec(sql) {
    const activePool = await this._getPool();
    await activePool.query(sql);
  }

  async query(sql, params = []) {
    const activePool = await this._getPool();
    const res = await activePool.query(convertPlaceholdersToPg(sql), params);
    return res.rows;
  }

  async get(sql, params = []) {
    const rows = await this.query(sql, params);
    return rows[0] || null;
  }

  async run(sql, params = []) {
    const activePool = await this._getPool();
    const res = await activePool.query(convertPlaceholdersToPg(sql), params);
    return { changes: res.rowCount || 0, lastInsertRowid: null };
  }

  async insert(sql, params = []) {
    const pgSql = /\bRETURNING\b/i.test(sql)
      ? convertPlaceholdersToPg(sql)
      : `${convertPlaceholdersToPg(sql)} RETURNING id`;
    const rows = await this.query(pgSql, params);
    return rows[0]?.id ?? null;
  }

  async transaction(fn) {
    const activePool = await this._getPool();
    const client = await activePool.connect();
    const txWrapper = {
      client: 'postgres',
      exec: (sql) => client.query(sql),
      query: async (sql, params = []) => (await client.query(convertPlaceholdersToPg(sql), params)).rows,
      get: async (sql, params = []) => (await client.query(convertPlaceholdersToPg(sql), params)).rows[0] || null,
      run: async (sql, params = []) => {
        const res = await client.query(convertPlaceholdersToPg(sql), params);
        return { changes: res.rowCount || 0, lastInsertRowid: null };
      },
      insert: async (sql, params = []) => {
        const pgSql = /\bRETURNING\b/i.test(sql)
          ? convertPlaceholdersToPg(sql)
          : `${convertPlaceholdersToPg(sql)} RETURNING id`;
        const res = await client.query(pgSql, params);
        return res.rows[0]?.id ?? null;
      },
    };
    try {
      await client.query('BEGIN');
      const result = await fn(txWrapper);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async close() {
    if (this.pool) await this.pool.end();
  }
}

class MysqlAdapter {
  constructor(connectionString) {
    this.client = 'mysql';
    this.connectionString = connectionString;
    this.pool = null;
  }

  async _getPool() {
    if (this.pool) return this.pool;
    // Dynamically loaded only when DB_CLIENT=mysql in CLOUD mode
    const mysql = require('mysql2/promise');
    this.pool = mysql.createPool(this.connectionString);
    return this.pool;
  }

  async exec(sql) {
    const pool = await this._getPool();
    await pool.query(sql);
  }

  async query(sql, params = []) {
    const pool = await this._getPool();
    const [rows] = await pool.execute(sql, params);
    return rows;
  }

  async get(sql, params = []) {
    const rows = await this.query(sql, params);
    return rows[0] || null;
  }

  async run(sql, params = []) {
    const pool = await this._getPool();
    const [res] = await pool.execute(sql, params);
    return { changes: res.affectedRows || 0, lastInsertRowid: res.insertId || null };
  }

  async insert(sql, params = []) {
    const res = await this.run(sql, params);
    return res.lastInsertRowid;
  }

  async transaction(fn) {
    const pool = await this._getPool();
    const conn = await pool.getConnection();
    const txWrapper = {
      client: 'mysql',
      exec: (sql) => conn.query(sql),
      query: async (sql, params = []) => (await conn.execute(sql, params))[0],
      get: async (sql, params = []) => (await conn.execute(sql, params))[0][0] || null,
      run: async (sql, params = []) => {
        const [res] = await conn.execute(sql, params);
        return { changes: res.affectedRows || 0, lastInsertRowid: res.insertId || null };
      },
      insert: async (sql, params = []) => {
        const [res] = await conn.execute(sql, params);
        return res.insertId || null;
      },
    };
    try {
      await conn.beginTransaction();
      const result = await fn(txWrapper);
      await conn.commit();
      return result;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  async close() {
    if (this.pool) await this.pool.end();
  }
}

let activeDb = null;

function createDatabaseAdapter(overrideConfig = {}) {
  const client = (overrideConfig.client || config.db.client || 'sqlite').toLowerCase();
  if (client === 'postgres' || client === 'postgresql') {
    const url = overrideConfig.databaseUrl || config.db.databaseUrl;
    if (!url) throw new Error('DATABASE_URL is required when DB_CLIENT=postgres');
    return new PostgresAdapter(url);
  }
  if (client === 'mysql') {
    const url = overrideConfig.mysqlUrl || config.db.mysqlUrl;
    if (!url) throw new Error('MYSQL_URL is required when DB_CLIENT=mysql');
    return new MysqlAdapter(url);
  }
  const sqlitePath = overrideConfig.sqlitePath || config.db.sqlitePath;
  return new SqliteAdapter(sqlitePath);
}

function getDb() {
  if (!activeDb) {
    activeDb = createDatabaseAdapter();
  }
  return activeDb;
}

function setDb(customAdapter) {
  activeDb = customAdapter;
  return activeDb;
}

module.exports = {
  pool,
  createDatabaseAdapter,
  getDb,
  setDb,
  SqliteAdapter,
  PostgresAdapter,
  MysqlAdapter,
};
