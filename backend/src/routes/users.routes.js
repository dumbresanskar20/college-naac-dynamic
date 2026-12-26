/**
 * users.routes.js — RBAC Users, Roles & Permissions Matrix, and Administrative Audit Logs
 */
const { Router } = require('express');
const usersController = require('../controllers/users.controller');
const { verifyToken, requirePermission } = require('../middlewares/auth');
const { createUserRules, updateUserRules } = require('../validators/portal.validator');
const { idParamRule } = require('../validators/common.validator');
const validate = require('../middlewares/validator');

const router = Router();

router.get('/roles', verifyToken, requirePermission('users.manage', 'dashboard.view'), usersController.getRolesAndPermissions);
router.get('/audit-logs', verifyToken, requirePermission('audit.view', 'users.manage'), usersController.getAuditLogs);

router.get('/', verifyToken, requirePermission('users.manage'), usersController.listUsers);
router.post('/', verifyToken, requirePermission('users.manage'), createUserRules, validate, usersController.createUser);
router.put('/:id', verifyToken, requirePermission('users.manage'), idParamRule, updateUserRules, validate, usersController.updateUser);
router.delete('/:id', verifyToken, requirePermission('users.manage'), idParamRule, validate, usersController.deleteUser);

module.exports = router;
