const express = require('express');
const config = require('../config/env');
const { getDb } = require('../database/dbAdapter');
const { getLanIpv4Addresses, getPrimaryLanUrl } = require('../utils/network');

const router = express.Router();

router.get('/', async (_req, res, next) => {
  try {
    const db = getDb();
    await db.get('SELECT 1 AS ok');
    res.json({
      success: true,
      service: 'Kalaikoodam Fibre API',
      mode: config.mode,
      dbClient: db.client,
      lanUrl: config.isLocal ? getPrimaryLanUrl(config.port) : config.appPublicUrl || null,
      lanInterfaces: config.isLocal ? getLanIpv4Addresses() : [],
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
