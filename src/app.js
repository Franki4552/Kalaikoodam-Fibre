const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const config = require('./config/env');
const apiRouter = require('./routes');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      crossOriginOpenerPolicy: false,
    })
  );

  const corsOptions =
    config.isLocal || config.corsOrigins === '*'
      ? { origin: true, credentials: true }
      : {
          origin: config.corsOrigins
            .split(',')
            .map((o) => o.trim())
            .filter(Boolean),
          credentials: true,
        };

  app.use(cors(corsOptions));
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));

  // Uploaded product images
  app.use('/uploads', express.static(config.uploadsDir));

  // Shared API endpoints
  app.use('/api', apiRouter);

  // Serve built React frontend in LAN / Cloud single-server deployment
  if (fs.existsSync(config.frontendDistDir)) {
    app.use(express.static(config.frontendDistDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
        return next();
      }
      return res.sendFile(path.join(config.frontendDistDir, 'index.html'));
    });
  } else {
    app.get('/', (_req, res) => {
      res.json({
        service: 'Kalaikoodam Fibre API',
        status: 'running',
        note: 'Frontend production build not found yet. Run "npm run build" in root or run Vite dev server.',
      });
    });
  }

  app.use('/api/*', notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = {
  createApp,
};
