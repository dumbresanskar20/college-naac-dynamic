/**
 * contact.routes.js — Contact Inquiry Routes
 */
const { Router } = require('express');
const contactController = require('../controllers/contact.controller');
const { verifyToken, requirePermission } = require('../middlewares/auth');
const { formLimiter } = require('../middlewares/rateLimiter');
const { createContactRules, updateContactStatusRules } = require('../validators/contact.validator');
const { idParamRule } = require('../validators/common.validator');
const validate = require('../middlewares/validator');

const router = Router();

router.post('/', formLimiter, createContactRules, validate, contactController.create);

router.get('/', verifyToken, requirePermission('enquiries.manage'), contactController.getAll);
router.get('/:id', verifyToken, requirePermission('enquiries.manage'), idParamRule, validate, contactController.getById);
router.patch('/:id', verifyToken, requirePermission('enquiries.manage'), idParamRule, updateContactStatusRules, validate, contactController.update);
router.delete('/:id', verifyToken, requirePermission('enquiries.manage'), idParamRule, validate, contactController.remove);

module.exports = router;
