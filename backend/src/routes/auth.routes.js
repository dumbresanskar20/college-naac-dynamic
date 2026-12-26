/**
 * auth.routes.js — Authentication routes with login rate limiting and audit logging
 */
const { Router } = require('express');
const authController = require('../controllers/auth.controller');
const { verifyToken, requireAdmin } = require('../middlewares/auth');
const { loginLimiter } = require('../middlewares/rateLimiter');
const { loginRules, updateProfileRules } = require('../validators/auth.validator');
const validate = require('../middlewares/validator');

const router = Router();

router.post('/login', loginLimiter, loginRules, validate, authController.login);
router.get('/verify', verifyToken, authController.verify);
router.get('/me', verifyToken, authController.getProfile);
router.patch('/me', verifyToken, requireAdmin, updateProfileRules, validate, authController.updateProfile);

module.exports = router;
