function formatTime() {
  return new Date().toISOString();
}

const logger = {
  info(message, meta) {
    if (meta !== undefined) {
      console.log(`[${formatTime()}] [INFO] ${message}`, meta);
    } else {
      console.log(`[${formatTime()}] [INFO] ${message}`);
    }
  },
  warn(message, meta) {
    if (meta !== undefined) {
      console.warn(`[${formatTime()}] [WARN] ${message}`, meta);
    } else {
      console.warn(`[${formatTime()}] [WARN] ${message}`);
    }
  },
  error(message, meta) {
    if (meta !== undefined) {
      console.error(`[${formatTime()}] [ERROR] ${message}`, meta);
    } else {
      console.error(`[${formatTime()}] [ERROR] ${message}`);
    }
  },
};

module.exports = logger;
