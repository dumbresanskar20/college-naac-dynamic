/**
 * departments.routes.js — Academic Departments & Department Detail API
 */
const { Router } = require('express');
const departmentsController = require('../controllers/departments.controller');
const { verifyToken, optionalAuth, requirePermission } = require('../middlewares/auth');
const { mixedUpload, verifyUploadedFiles } = require('../middlewares/upload');
const { idParamRule } = require('../validators/common.validator');
const { departmentPhoneRule } = require('../validators/academics.validator');
const validate = require('../middlewares/validator');

const router = Router();
const uploadFields = mixedUpload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'hodPhoto', maxCount: 1 },
]);

// Public
router.get('/', departmentsController.list);
router.get('/detail/:slugOrId', optionalAuth, departmentsController.getDepartmentDetail);

// Admin Protected
router.get('/all', verifyToken, requirePermission('academics.manage', 'naac.manage'), departmentsController.getAll);
router.get('/:id(\\d+)', verifyToken, requirePermission('academics.manage', 'naac.manage'), idParamRule, validate, departmentsController.getById);

// Public non-numeric slug fallback (e.g. /api/departments/computer-science)
router.get('/:slugOrId', optionalAuth, departmentsController.getDepartmentDetail);

router.post(
  '/',
  verifyToken,
  requirePermission('academics.manage'),
  uploadFields,
  verifyUploadedFiles,
  departmentPhoneRule,
  validate,
  departmentsController.create
);

router.put(
  '/:id',
  verifyToken,
  requirePermission('academics.manage'),
  uploadFields,
  verifyUploadedFiles,
  idParamRule,
  departmentPhoneRule,
  validate,
  departmentsController.update
);

router.delete('/:id', verifyToken, requirePermission('academics.manage'), idParamRule, validate, departmentsController.remove);

module.exports = router;
