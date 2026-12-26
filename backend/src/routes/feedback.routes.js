/**
 * feedback.routes.js — Stakeholder Feedback Forms, Aggregate Analytics, Private Admin Responses & Published Feedback Reports
 */
const { Router } = require('express');
const feedbackController = require('../controllers/feedback.controller');
const { mountCrudRoutes } = require('./crudRouteFactory');
const { verifyToken, requirePermission } = require('../middlewares/auth');
const { formLimiter } = require('../middlewares/rateLimiter');
const { mixedUpload } = require('../middlewares/upload');
const { submitFeedbackRules } = require('../validators/portal.validator');
const { idParamRule } = require('../validators/common.validator');
const validate = require('../middlewares/validator');

const router = Router();
const uploadFields = mixedUpload.fields([
  { name: 'reportFile', maxCount: 1 },
  { name: 'atrFile', maxCount: 1 },
]);

// Public feedback submission & anonymized aggregate statistics
router.post('/', formLimiter, submitFeedbackRules, validate, feedbackController.submitFeedback);
router.get('/summary', feedbackController.getAggregateSummary);

// Feedback Analysis & Action Taken Reports (Public list of published reports + Admin CRUD)
mountCrudRoutes(router, '/reports', feedbackController.reports, {
  permissions: ['feedback.manage', 'iqac.manage'],
  upload: uploadFields,
});

// Admin-only individual feedback responses (never exposed publicly)
router.get('/responses', verifyToken, requirePermission('feedback.manage', 'iqac.manage'), feedbackController.getAllResponses);
router.delete('/responses/:id', verifyToken, requirePermission('feedback.manage'), idParamRule, validate, feedbackController.deleteResponse);

module.exports = router;
