const config = require('./src/config/env');
const logger = require('./src/config/logger');
const { getDb } = require('./src/database/dbAdapter');
const { runMigrations } = require('./src/database/migrations/001_initial_schema');
const { seedDatabase } = require('./src/database/seed');
const { createApp } = require('./src/app');
const { getLanIpv4Addresses } = require('./src/utils/network');

async function bootstrap() {
  const db = getDb();
  await runMigrations(db);
  await seedDatabase(db);

  const app = createApp();
  const server = app.listen(config.port, config.host, () => {
    logger.info(`==========================================================`);
    logger.info(`  Kalaikoodam Fibre Server Started`);
    logger.info(`  Mode: ${config.mode} | DB: ${db.client.toUpperCase()}`);
    logger.info(`  Local: http://localhost:${config.port}`);
    if (config.isLocal) {
      const lanIps = getLanIpv4Addresses();
      for (const iface of lanIps) {
        logger.info(`  LAN (${iface.interface}): http://${iface.address}:${config.port}`);
      }
    } else if (config.appPublicUrl) {
      logger.info(`  Public URL: ${config.appPublicUrl}`);
    }
    logger.info(`==========================================================`);
  });

  const shutdown = async () => {
    logger.info('Shutting down Kalaikoodam Fibre server...');
    server.close(async () => {
      await db.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  logger.error('Failed to start Kalaikoodam Fibre server', err);
  process.exit(1);
});
