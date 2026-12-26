/**
 * auth.js — JWT Authentication & Role-Based Authorization Middleware
 */
const AuthService = require('../services/auth.service');
const { UnauthorizedError, ForbiddenError } = require('../utils/ApiError');
const { hasPermission, isDashboardRole } = require('../utils/rbac');
const logger = require('../utils/logger');

async function verifyToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Authentication token missing. Please log in.');
    }

    const token = authHeader.split('Bearer ')[1]?.trim();
    if (!token) {
      throw new UnauthorizedError('Empty authentication token provided.');
    }

    const decoded = AuthService.verifyToken(token);
    req.user = decoded;
    next();
  } catch (error) {
    if (error.statusCode) {
      return next(error);
    }
    logger.warn('Auth middleware rejection:', error.message);
    return next(new UnauthorizedError('Invalid or expired authentication session.'));
  }
}

function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }
  const token = authHeader.split('Bearer ')[1]?.trim();
  if (!token) return next();
  try {
    req.user = AuthService.verifyToken(token);
  } catch {
    req.user = null;
  }
  return next();
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    return next(new UnauthorizedError('Authentication required'));
  }

  if (!isDashboardRole(req.user.role) && req.user.isAdmin !== true) {
    logger.warn(`Access denied for ${req.user.email} on ${req.method} ${req.originalUrl}`);
    return next(new ForbiddenError('Administrative access required.'));
  }

  next();
}

function requirePermission(...requiredPermissions) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }
    if (!isDashboardRole(req.user.role) && req.user.isAdmin !== true) {
      return next(new ForbiddenError('Administrative access required.'));
    }

    const allowed = requiredPermissions.some((perm) => hasPermission(req.user, perm));
    if (!allowed) {
      logger.warn(`Permission denied (${requiredPermissions.join(', ')}) for ${req.user.email} on ${req.method} ${req.originalUrl}`);
      return next(new ForbiddenError('You do not have permission to perform this action.'));
    }
    next();
  };
}

function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }
    const userRole = String(req.user.role || '').toLowerCase();
    const expanded = new Set(roles.map((r) => r.toLowerCase()));
    if (expanded.has('super_admin')) expanded.add('admin');
    if (!expanded.has(userRole)) {
      return next(new ForbiddenError('Insufficient role privileges for this operation.'));
    }
    next();
  };
}

module.exports = {
  verifyToken,
  optionalAuth,
  requireAdmin,
  requirePermission,
  requireRoles,
};
