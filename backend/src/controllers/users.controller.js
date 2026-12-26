/**
 * users.controller.js — Admin User, Roles & Permissions, and Audit Log Controller
 */
const bcrypt = require('bcryptjs');
const { db } = require('../config/database');
const { rowToCamel } = require('../services/sql.service');
const AuditService = require('../services/audit.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { PAGINATION } = require('../utils/constants');
const { ROLES, PERMISSIONS, ROLE_PERMISSION_MAP, isDashboardRole } = require('../utils/rbac');
const { BadRequestError, ConflictError, NotFoundError } = require('../utils/ApiError');

const listUsers = asyncHandler(async (req, res) => {
  const { page = 1, limit = PAGINATION.MAX_LIMIT, role, search } = req.query;
  const p = Math.max(1, parseInt(page, 10) || 1);
  const lim = Math.min(parseInt(limit, 10) || PAGINATION.MAX_LIMIT, PAGINATION.MAX_LIMIT);
  const offset = (p - 1) * lim;

  const where = ['1 = 1'];
  const params = [];
  if (role && role !== 'all') { where.push('u.role = ?'); params.push(role); }
  if (search) {
    where.push('(u.name LIKE ? OR u.email LIKE ? OR u.designation LIKE ?)');
    const q = `%${search.trim()}%`;
    params.push(q, q, q);
  }

  const countRow = await db.get(`SELECT COUNT(*) AS total FROM users u WHERE ${where.join(' AND ')}`, params);
  const total = Number(countRow?.total || 0);
  const totalPages = Math.ceil(total / lim) || 1;

  const rows = await db.all(
    `SELECT u.id, u.email, u.name, u.role, u.department_id, d.name AS department_name,
            u.designation, u.is_active, u.last_login_at, u.created_at, u.updated_at
     FROM users u
     LEFT JOIN departments d ON d.id = u.department_id
     WHERE ${where.join(' AND ')}
     ORDER BY u.id ASC
     LIMIT ${lim} OFFSET ${offset}`,
    params
  );

  ApiResponse.paginated(res, rows.map(rowToCamel), {
    page: p, limit: lim, total, totalPages, hasNext: p < totalPages, hasPrev: p > 1,
  }, 'Portal users fetched');
});

const createUser = asyncHandler(async (req, res) => {
  const { email, password, name, role = ROLES.FACULTY, departmentId, designation, isActive = true } = req.body;
  if (!email || !password || !name) {
    throw new BadRequestError('Name, email, and password are required.');
  }
  if (!isDashboardRole(role)) {
    throw new BadRequestError('Invalid role specified.');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await db.get('SELECT id FROM users WHERE LOWER(email) = ?', [normalizedEmail]);
  if (existing) {
    throw new ConflictError('A user with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const result = await db.run(
    `INSERT INTO users (email, password_hash, name, role, department_id, designation, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      normalizedEmail,
      passwordHash,
      name.trim(),
      role,
      departmentId ? Number(departmentId) : null,
      designation || '',
      isActive !== false && isActive !== 'false' ? 1 : 0,
    ]
  );

  const created = await db.get(
    'SELECT id, email, name, role, department_id, designation, is_active, created_at FROM users WHERE id = ?',
    [result.lastID]
  );

  await AuditService.log(req, {
    action: 'CREATE',
    module: 'users',
    entityId: result.lastID,
    summary: `Created user ${normalizedEmail} with role ${role}`,
  });

  ApiResponse.created(res, rowToCamel(created), 'User created successfully');
});

const updateUser = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await db.get('SELECT * FROM users WHERE id = ?', [id]);
  if (!existing) throw new NotFoundError('User');

  const { email, password, name, role, departmentId, designation, isActive } = req.body;
  const nextEmail = email ? email.trim().toLowerCase() : existing.email;
  if (email && nextEmail !== existing.email.toLowerCase()) {
    const dup = await db.get('SELECT id FROM users WHERE LOWER(email) = ? AND id <> ?', [nextEmail, id]);
    if (dup) throw new ConflictError('Another user already uses this email.');
  }

  if (role && !isDashboardRole(role)) {
    throw new BadRequestError('Invalid role specified.');
  }

  // Prevent disabling own super admin account accidentally
  if (req.user?.id === id && (isActive === false || isActive === 'false')) {
    throw new BadRequestError('You cannot deactivate your own active session account.');
  }

  const passwordHash = password ? await bcrypt.hash(password, 12) : existing.password_hash;

  await db.run(
    `UPDATE users SET email = ?, password_hash = ?, name = ?, role = ?, department_id = ?, designation = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [
      nextEmail,
      passwordHash,
      name !== undefined ? name.trim() : existing.name,
      role || existing.role,
      departmentId !== undefined ? (departmentId ? Number(departmentId) : null) : existing.department_id,
      designation !== undefined ? designation : existing.designation,
      isActive !== undefined ? (isActive === true || isActive === 'true' || isActive === 1 ? 1 : 0) : existing.is_active,
      id,
    ]
  );

  const updated = await db.get(
    'SELECT id, email, name, role, department_id, designation, is_active, created_at, updated_at FROM users WHERE id = ?',
    [id]
  );

  await AuditService.log(req, {
    action: 'UPDATE',
    module: 'users',
    entityId: id,
    summary: `Updated user ${updated.email} (Role: ${updated.role})`,
  });

  ApiResponse.success(res, rowToCamel(updated), 'User updated successfully');
});

const deleteUser = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (req.user?.id === id) {
    throw new BadRequestError('You cannot delete your own account.');
  }
  const existing = await db.get('SELECT id, email FROM users WHERE id = ?', [id]);
  if (!existing) throw new NotFoundError('User');

  await db.run('DELETE FROM users WHERE id = ?', [id]);
  await AuditService.log(req, {
    action: 'DELETE',
    module: 'users',
    entityId: id,
    summary: `Deleted user ${existing.email}`,
  });

  ApiResponse.success(res, { id, deleted: true }, 'User deleted');
});

const getRolesAndPermissions = asyncHandler(async (req, res) => {
  const rolesRows = await db.all('SELECT * FROM roles ORDER BY id ASC');
  const matrix = rolesRows.map((r) => ({
    ...rowToCamel(r),
    permissions: ROLE_PERMISSION_MAP[r.slug] || [],
  }));
  ApiResponse.success(res, { roles: matrix, permissions: PERMISSIONS }, 'Roles and permissions matrix fetched');
});

const getAuditLogs = asyncHandler(async (req, res) => {
  const { page = 1, limit = 50, module: mod, action, search } = req.query;
  const p = Math.max(1, parseInt(page, 10) || 1);
  const lim = Math.min(parseInt(limit, 10) || 50, PAGINATION.MAX_LIMIT);
  const offset = (p - 1) * lim;

  const where = ['1 = 1'];
  const params = [];
  if (mod && mod !== 'all') { where.push('module = ?'); params.push(mod); }
  if (action && action !== 'all') { where.push('action = ?'); params.push(action); }
  if (search) {
    where.push('(user_email LIKE ? OR summary LIKE ? OR module LIKE ?)');
    const q = `%${search.trim()}%`;
    params.push(q, q, q);
  }

  const countRow = await db.get(`SELECT COUNT(*) AS total FROM audit_logs WHERE ${where.join(' AND ')}`, params);
  const total = Number(countRow?.total || 0);
  const totalPages = Math.ceil(total / lim) || 1;

  const rows = await db.all(
    `SELECT * FROM audit_logs WHERE ${where.join(' AND ')} ORDER BY id DESC LIMIT ${lim} OFFSET ${offset}`,
    params
  );

  ApiResponse.paginated(res, rows.map(rowToCamel), {
    page: p, limit: lim, total, totalPages, hasNext: p < totalPages, hasPrev: p > 1,
  }, 'Audit logs fetched');
});

module.exports = {
  listUsers,
  createUser,
  updateUser,
  deleteUser,
  getRolesAndPermissions,
  getAuditLogs,
};
