const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const config = require('../config/env');

async function hashPassword(plainText) {
  return bcrypt.hash(String(plainText), config.auth.bcryptRounds);
}

async function verifyPassword(plainText, hash) {
  if (!plainText || !hash) return false;
  return bcrypt.compare(String(plainText), String(hash));
}

function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

function generateNumericOtp(digits = 6) {
  const min = 10 ** (digits - 1);
  const max = 10 ** digits;
  return String(crypto.randomInt(min, max));
}

function generateRandomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

function generateUuid() {
  return crypto.randomUUID();
}

module.exports = {
  hashPassword,
  verifyPassword,
  sha256,
  generateNumericOtp,
  generateRandomToken,
  generateUuid,
};
