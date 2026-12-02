const path = require('path');
const dotenv = require('dotenv');

const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');
dotenv.config({ path: path.join(ROOT_DIR, '.env') });

const mode = (process.env.MODE || 'LOCAL').toUpperCase() === 'CLOUD' ? 'CLOUD' : 'LOCAL';
const dbClient = (process.env.DB_CLIENT || 'sqlite').toLowerCase();

function resolvePathFromRoot(targetPath, fallbackRelative) {
  const chosen = targetPath || fallbackRelative;
  return path.isAbsolute(chosen) ? chosen : path.resolve(ROOT_DIR, chosen);
}

const config = {
  rootDir: ROOT_DIR,
  backendDir: path.resolve(ROOT_DIR, 'backend'),
  frontendDistDir: path.resolve(ROOT_DIR, 'frontend', 'dist'),
  uploadsDir: path.resolve(ROOT_DIR, 'backend', 'uploads'),
  logsDir: path.resolve(ROOT_DIR, 'backend', 'logs'),
  logoPath: path.resolve(ROOT_DIR, 'backend', 'assets', 'logo.png'),

  mode,
  isLocal: mode === 'LOCAL',
  isCloud: mode === 'CLOUD',

  host: process.env.HOST || '0.0.0.0',
  port: Number(process.env.PORT || 3000),

  db: {
    client: dbClient, // 'sqlite' | 'postgres' | 'mysql'
    sqlitePath: resolvePathFromRoot(process.env.SQLITE_PATH, './backend/data/kalaikoodam.db'),
    databaseUrl: process.env.DATABASE_URL || '',
    mysqlUrl: process.env.MYSQL_URL || '',
  },

  auth: {
    jwtSecret: process.env.JWT_SECRET || 'kalaikoodam-fibre-fallback-secret-change-me',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
    jwtRememberExpiresIn: process.env.JWT_REMEMBER_EXPIRES_IN || '30d',
    bcryptRounds: Number(process.env.BCRYPT_ROUNDS || 10),
  },

  corsOrigins: process.env.CORS_ORIGINS || '*',
  lowStockThreshold: Number(process.env.LOW_STOCK_THRESHOLD || 5),

  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'Kalaikoodam Fibre <no-reply@kalaikoodamfibre.local>',
  },

  appPublicUrl: process.env.APP_PUBLIC_URL || '',
};

module.exports = config;
