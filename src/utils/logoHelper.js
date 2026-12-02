const fs = require('fs');
const config = require('../config/env');

function getLogoBuffer() {
  if (fs.existsSync(config.logoPath)) {
    return fs.readFileSync(config.logoPath);
  }
  return null;
}

function getLogoBase64DataUri() {
  const buf = getLogoBuffer();
  if (!buf) return null;
  return `data:image/png;base64,${buf.toString('base64')}`;
}

module.exports = {
  getLogoBuffer,
  getLogoBase64DataUri,
};
