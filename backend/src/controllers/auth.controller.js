/**
 * auth.controller.js — Native JWT & RBAC Authentication Controller
 */
const AuthService = require('../services/auth.service');
const AuditService = require('../services/audit.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await AuthService.login(email, password);

  await AuditService.log(
    { user: result.user, headers: req.headers, ip: req.ip },
    {
      action: 'LOGIN',
      module: 'auth',
      entityId: result.user.id,
      summary: `User ${result.user.email} (${result.user.role}) logged in`,
    }
  );

  ApiResponse.success(
    res,
    {
      token: result.token,
      idToken: result.token,
      user: result.user,
      uid: result.user.id,
      email: result.user.email,
      displayName: result.user.name,
      role: result.user.role,
      permissions: result.user.permissions,
      isAdmin: result.user.isAdmin,
    },
    'Login successful'
  );
});

const verify = asyncHandler(async (req, res) => {
  const profile = await AuthService.getUserById(req.user.id);
  const effectiveUser = profile || req.user;
  ApiResponse.success(
    res,
    {
      valid: true,
      user: effectiveUser,
      uid: effectiveUser.id,
      email: effectiveUser.email,
      role: effectiveUser.role,
      permissions: effectiveUser.permissions || req.user.permissions || [],
      isAdmin: true,
    },
    'Authentication session is valid'
  );
});

const getProfile = asyncHandler(async (req, res) => {
  const profile = await AuthService.getUserById(req.user.id);
  ApiResponse.success(res, profile, 'User profile retrieved');
});

const updateProfile = asyncHandler(async (req, res) => {
  const result = await AuthService.updateOwnProfile(req.user.id, req.body);
  await AuditService.log(req, {
    action: 'UPDATE',
    module: 'auth',
    entityId: req.user.id,
    summary: `Updated own profile (${result.user.email})`,
  });
  ApiResponse.success(res, result, 'Profile updated');
});

module.exports = { login, verify, getProfile, updateProfile };
