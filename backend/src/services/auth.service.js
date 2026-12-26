/**
 * auth.service.js — Native JWT & Bcrypt Authentication Service with RBAC
 */
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../config/database');
const { env } = require('../config/env');
const {
  UnauthorizedError,
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
} = require('../utils/ApiError');
const {
  normalizeRole,
  getPermissionsForRole,
  isDashboardRole,
} = require('../utils/rbac');
const logger = require('../utils/logger');

class AuthService {
  static async resolveUserPermissions(role) {
    const normalized = normalizeRole(role);
    try {
      const rows = await db.all(
        `SELECT p.slug
         FROM permissions p
         INNER JOIN role_permissions rp ON rp.permission_id = p.id
         INNER JOIN roles r ON r.id = rp.role_id
         WHERE r.slug = ?`,
        [normalized]
      );
      if (Array.isArray(rows) && rows.length > 0) {
        return rows.map((r) => r.slug);
      }
    } catch {
      // Fallback to static role-permission map if RBAC tables are unavailable or mocked
    }
    return getPermissionsForRole(role);
  }

  static async login(email, password) {
    if (!email || !password) {
      throw new BadRequestError('Email and password are required');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await db.get('SELECT * FROM users WHERE LOWER(email) = ?', [normalizedEmail]);

    if (!user) {
      logger.warn(`Auth: Failed login attempt for unknown user: ${email}`);
      throw new UnauthorizedError('Invalid email or password');
    }

    if (user.is_active === 0 || user.is_active === false) {
      logger.warn(`Auth: Disabled account login attempt: ${email}`);
      throw new ForbiddenError('This account has been deactivated. Contact the administrator.');
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      logger.warn(`Auth: Incorrect password for user: ${email}`);
      throw new UnauthorizedError('Invalid email or password');
    }

    if (!isDashboardRole(user.role)) {
      throw new ForbiddenError('Portal administrative access is not enabled for this account.');
    }

    const permissions = await this.resolveUserPermissions(user.role);

    try {
      await db.run('UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?', [user.id]);
    } catch {
      // Ignore if column not present in legacy test mock
    }

    const tokenPayload = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      departmentId: user.department_id || null,
      designation: user.designation || null,
      isAdmin: true,
      permissions,
    };

    const token = jwt.sign(tokenPayload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });

    logger.info(`Auth: Successful login for ${user.email} (Role: ${user.role})`);

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        departmentId: user.department_id || null,
        designation: user.designation || null,
        isAdmin: true,
        permissions,
      },
    };
  }

  static verifyToken(token) {
    try {
      return jwt.verify(token, env.JWT_SECRET);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        throw new UnauthorizedError('Session has expired. Please log in again.');
      }
      throw new UnauthorizedError('Invalid authentication token.');
    }
  }

  static async getUserById(id) {
    const user = await db.get(
      'SELECT id, email, name, role, department_id, designation, is_active, last_login_at, created_at FROM users WHERE id = ?',
      [id]
    );
    if (!user) return null;
    const permissions = await this.resolveUserPermissions(user.role);
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      departmentId: user.department_id || null,
      designation: user.designation || null,
      isActive: user.is_active !== 0,
      lastLoginAt: user.last_login_at || null,
      createdAt: user.created_at,
      permissions,
    };
  }

  static async updateOwnProfile(id, { name, email, currentPassword, newPassword }) {
    const user = await db.get(
      'SELECT id, email, name, password_hash, role FROM users WHERE id = ?',
      [id]
    );

    if (!user) {
      throw new NotFoundError('Admin account');
    }

    if (!isDashboardRole(user.role)) {
      throw new ForbiddenError('Administrator access required.');
    }

    const nextName = name !== undefined ? name.trim() : user.name;
    const nextEmail = email !== undefined ? email.trim().toLowerCase() : user.email;
    const nameChanged = nextName !== user.name;
    const emailChanged = nextEmail.toLowerCase() !== user.email.toLowerCase();
    const passwordChanged = Boolean(newPassword);

    if (!nameChanged && !emailChanged && !passwordChanged) {
      throw new BadRequestError('No profile changes were provided.');
    }

    if (emailChanged || passwordChanged) {
      if (!currentPassword) {
        throw new BadRequestError('Current password is required to change your email or password.');
      }

      const currentPasswordMatches = await bcrypt.compare(currentPassword, user.password_hash);
      if (!currentPasswordMatches) {
        throw new UnauthorizedError('Current password is incorrect.');
      }
    }

    if (emailChanged) {
      const existingUser = await db.get(
        'SELECT id FROM users WHERE LOWER(email) = ? AND id <> ?',
        [nextEmail, id]
      );
      if (existingUser) {
        throw new ConflictError('An account already uses this email address.');
      }
    }

    const passwordHash = passwordChanged
      ? await bcrypt.hash(newPassword, 12)
      : user.password_hash;

    await db.run(
      'UPDATE users SET email = ?, name = ?, password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [nextEmail, nextName, passwordHash, id]
    );

    const permissions = await this.resolveUserPermissions(user.role);
    const updatedUser = {
      id: user.id,
      email: nextEmail,
      name: nextName,
      role: user.role,
      isAdmin: true,
      permissions,
    };
    const token = jwt.sign(updatedUser, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });

    logger.info(`Auth: Profile updated for user id ${user.id}`, {
      nameChanged,
      emailChanged,
      passwordChanged,
    });

    return { token, user: updatedUser };
  }

  static async createOrUpdateAdmin({
    email,
    password,
    name = 'Portal Administrator',
    role = 'super_admin',
    designation = 'System Administrator',
  }) {
    const normalizedEmail = email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(password, 12);

    const existing = await db.get('SELECT id FROM users WHERE LOWER(email) = ?', [normalizedEmail]);

    if (existing) {
      await db.run(
        'UPDATE users SET password_hash = ?, name = ?, role = ?, designation = ?, is_active = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [passwordHash, name, role, designation, existing.id]
      );
      logger.info(`Auth: Updated existing user: ${normalizedEmail}`);
      return { id: existing.id, email: normalizedEmail, updated: true };
    }

    const result = await db.run(
      'INSERT INTO users (email, password_hash, name, role, designation, is_active) VALUES (?, ?, ?, ?, ?, 1)',
      [normalizedEmail, passwordHash, name, role, designation]
    );
    logger.info(`Auth: Created new user: ${normalizedEmail}`);
    return { id: result.lastID, email: normalizedEmail, created: true };
  }
}

module.exports = AuthService;
