/**
 * admission.routes.js — College Admission Enquiry Routes
 */
const { Router } = require('express');
const admissionController = require('../controllers/admission.controller');
const { verifyToken, requirePermission } = require('../middlewares/auth');
const { formLimiter } = require('../middlewares/rateLimiter');
const { createAdmissionRules, updateAdmissionStatusRules } = require('../validators/admission.validator');
const { idParamRule } = require('../validators/common.validator');
const validate = require('../middlewares/validator');

const router = Router();

router.post('/', formLimiter, createAdmissionRules, validate, admissionController.create);

router.get('/', verifyToken, requirePermission('enquiries.manage'), admissionController.getAll);
router.get('/:id', verifyToken, requirePermission('enquiries.manage'), idParamRule, validate, admissionController.getById);
router.patch('/:id', verifyToken, requirePermission('enquiries.manage'), idParamRule, updateAdmissionStatusRules, validate, admissionController.update);
router.delete('/:id', verifyToken, requirePermission('enquiries.manage'), idParamRule, validate, admissionController.remove);

module.exports = router;
