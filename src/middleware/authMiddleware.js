const authService = require('../services/authService');
const { AppError } = require('../domain/validators');
const { ROLES } = require('../domain/constants');

async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) {
      return next(new AppError('Authentication required', 401));
    }

    const { user, sessionId } = await authService.validateSessionToken(token);
    req.user = user;
    req.sessionId = sessionId;
    return next();
  } catch (err) {
    return next(err);
  }
}

function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      if (req.user.role === ROLES.ADMIN && allowedRoles.includes(ROLES.USER)) {
        return next(new AppError('Administrators cannot purchase products, add to cart, or place orders', 403));
      }
      return next(new AppError('You do not have permission to perform this action', 403));
    }
    return next();
  };
}

module.exports = {
  authenticate,
  requireRole,
  requireAdmin: requireRole(ROLES.ADMIN),
  requireUser: requireRole(ROLES.USER),
};
