/**
 * grievances.routes.js — Confidential Grievance Submission & Authorized Redressal Management
 * Note: Individual grievances are strictly private and NEVER exposed via public GET endpoints.
 */
const { Router } = require('express');
const grievancesController = require('../controllers/grievances.controller');
const { verifyToken, requirePermission } = require('../middlewares/auth');
const { formLimiter } = require('../middlewares/rateLimiter');
const { mixedUpload, verifyUploadedFiles } = require('../middlewares/upload');
const { submitGrievanceRules, updateGrievanceRules } = require('../validators/portal.validator');
const { idParamRule } = require('../validators/common.validator');
const validate = require('../middlewares/validator');

const router = Router();

// Public submission only (rate-limited, with optional private evidence attachment)
router.post(
  '/',
  formLimiter,
  mixedUpload.single('attachment'),
  verifyUploadedFiles,
  submitGrievanceRules,
  validate,
  grievancesController.submitGrievance
);

// Confidential Admin Access Only
router.get('/', verifyToken, requirePermission('grievances.manage', 'committees.manage'), grievancesController.getAll);
router.get('/:id', verifyToken, requirePermission('grievances.manage', 'committees.manage'), idParamRule, validate, grievancesController.getById);
router.get('/:id/attachment', verifyToken, requirePermission('grievances.manage', 'committees.manage'), idParamRule, validate, grievancesController.downloadAttachment);
router.patch('/:id', verifyToken, requirePermission('grievances.manage', 'committees.manage'), idParamRule, updateGrievanceRules, validate, grievancesController.update);
router.delete('/:id', verifyToken, requirePermission('grievances.manage'), idParamRule, validate, grievancesController.remove);

module.exports = router;
