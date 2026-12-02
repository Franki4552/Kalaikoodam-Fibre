const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

function normalizeRow(row) {
  if (!row) return null;
  return { ...row };
}

class SqliteAdapter {
  constructor(dbPath) {
    this.client = 'sqlite';
    this.dbPath = dbPath;
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA busy_timeout = 5000;');
    this._txQueue = Promise.resolve();
  }

  async exec(sql) {
    this.db.exec(sql);
  }

  async query(sql, params = []) {
    const stmt = this.db.prepare(sql);
    const rows = stmt.all(...params);
    return rows.map(normalizeRow);
  }

  async get(sql, params = []) {
    const stmt = this.db.prepare(sql);
    return normalizeRow(stmt.get(...params));
  }

  async run(sql, params = []) {
    const stmt = this.db.prepare(sql);
    const info = stmt.run(...params);
    return {
      changes: Number(info.changes || 0),
      lastInsertRowid: info.lastInsertRowid !== undefined ? Number(info.lastInsertRowid) : null,
    };
  }

  async insert(sql, params = []) {
    const res = await this.run(sql, params);
    return res.lastInsertRowid;
  }

  async transaction(fn) {
    const execute = async () => {
      this.db.exec('BEGIN IMMEDIATE');
      try {
        const result = await fn(this);
        this.db.exec('COMMIT');
        return result;
      } catch (err) {
        try {
          this.db.exec('ROLLBACK');
        } catch (_rollbackErr) {
          // ignore secondary rollback failure
        }
        throw err;
      }
    };

    const next = this._txQueue.then(execute, execute);
    this._txQueue = next.catch(() => {});
    return next;
  }

  async close() {
    this.db.close();
  }
}

module.exports = {
  SqliteAdapter,
};
