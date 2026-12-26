/**
 * alumni.routes.js — Private College Alumni Registrations Routes
 */
const { Router } = require('express');
const alumniController = require('../controllers/alumni.controller');
const { verifyToken, requirePermission } = require('../middlewares/auth');
const { formLimiter } = require('../middlewares/rateLimiter');
const { createAlumniRules } = require('../validators/alumni.validator');
const { idParamRule } = require('../validators/common.validator');
const validate = require('../middlewares/validator');

const router = Router();

router.post('/', formLimiter, createAlumniRules, validate, alumniController.create);

router.get('/', verifyToken, requirePermission('enquiries.manage'), alumniController.getAll);
router.get('/:id', verifyToken, requirePermission('enquiries.manage'), idParamRule, validate, alumniController.getById);
router.patch('/:id', verifyToken, requirePermission('enquiries.manage'), idParamRule, validate, alumniController.update);
router.delete('/:id', verifyToken, requirePermission('enquiries.manage'), idParamRule, validate, alumniController.remove);

module.exports = router;
