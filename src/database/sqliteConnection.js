const { Pool } = require('pg');

function normalizeRow(row) {
  if (!row) return null;
  return { ...row };
}

class PostgresAdapter {
  constructor() {
    this.client = 'postgres';

    this.pool = new Pool({
      connectionString: process.env.DatabaseURL,

      // Uncomment if using Neon, Supabase, Railway, Render, etc.
      ssl: process.env.DatabaseURL?.includes('localhost')
        ? false
        : {
            rejectUnauthorized: false,
          },
    });

    this._txQueue = Promise.resolve();
  }

  async exec(sql) {
    await this.pool.query(sql);
  }

  async query(sql, params = []) {
    const result = await this.pool.query(sql, params);
    return result.rows.map(normalizeRow);
  }

  async get(sql, params = []) {
    const result = await this.pool.query(sql, params);
    return normalizeRow(result.rows[0] || null);
  }

  async run(sql, params = []) {
    const result = await this.pool.query(sql, params);

    return {
      changes: Number(result.rowCount || 0),
      lastInsertRowid: null,
    };
  }

  async insert(sql, params = []) {
    const result = await this.pool.query(sql, params);

    if (!result.rows.length) {
      return null;
    }

    const firstRow = result.rows[0];

    return firstRow.id ?? Object.values(firstRow)[0];
  }

  async transaction(fn) {
    const execute = async () => {
      const client = await this.pool.connect();

      const tx = {
        client: 'postgres',

        exec: async (sql) => {
          await client.query(sql);
        },

        query: async (sql, params = []) => {
          const result = await client.query(sql, params);
          return result.rows.map(normalizeRow);
        },

        get: async (sql, params = []) => {
          const result = await client.query(sql, params);
          return normalizeRow(result.rows[0] || null);
        },

        run: async (sql, params = []) => {
          const result = await client.query(sql, params);

          return {
            changes: Number(result.rowCount || 0),
            lastInsertRowid: null,
          };
        },

        insert: async (sql, params = []) => {
          const result = await client.query(sql, params);

          if (!result.rows.length) {
            return null;
          }

          const firstRow = result.rows[0];

          return firstRow.id ?? Object.values(firstRow)[0];
        }
      };

      try {
        await client.query('BEGIN');

        const result = await fn(tx);

        await client.query('COMMIT');

        return result;
      } catch (error) {
        try {
          await client.query('ROLLBACK');
        } catch (_) {
          // Ignore rollback errors
        }

        throw error;
      } finally {
        client.release();
      }
    };

    const next = this._txQueue.then(execute, execute);

    this._txQueue = next.catch(() => {});

    return next;
  }

  async close() {
    await this.pool.end();
  }
}

module.exports = {
  PostgresAdapter,
};
