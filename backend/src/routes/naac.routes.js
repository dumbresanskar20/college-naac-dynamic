/**
 * naac.routes.js — NAAC Accreditation Frameworks, Cycles, Criteria, Key Indicators, Metrics, Documents, Reports & Certificates
 */
const { Router } = require('express');
const naacController = require('../controllers/naac.controller');
const { mountCrudRoutes } = require('./crudRouteFactory');
const { verifyToken, optionalAuth, requirePermission } = require('../middlewares/auth');
const { mixedUpload } = require('../middlewares/upload');
const { naacMetricRules } = require('../validators/portal.validator');
const { idParamRule } = require('../validators/common.validator');
const validate = require('../middlewares/validator');

const router = Router();
const singleFile = mixedUpload.single('file');

// Aggregated Public Overview
router.get('/overview', naacController.getPublicNaacOverview);

// Public Criterion / Attribute detail view (supports criterion code like C1 / A1 or ID)
router.get('/criteria/:codeOrId/detail', optionalAuth, naacController.getCriterionDetail);

// Joined metric listings (public only returns published unless authenticated admin explicitly inspects)
router.get('/metrics/joined', optionalAuth, naacController.metrics.listJoined);
router.patch(
  '/metrics/:id/status',
  verifyToken,
  requirePermission('naac.publish', 'naac.manage'),
  idParamRule,
  validate,
  naacController.metrics.updatePublication
);

mountCrudRoutes(router, '/frameworks', naacController.frameworks, {
  permissions: ['naac.manage', 'naac.publish'],
});

mountCrudRoutes(router, '/cycles', naacController.cycles, {
  permissions: ['naac.manage', 'naac.publish'],
});

mountCrudRoutes(router, '/criteria', naacController.criteria, {
  permissions: ['naac.manage', 'naac.publish'],
});

mountCrudRoutes(router, '/key-indicators', naacController.keyIndicators, {
  permissions: ['naac.manage', 'naac.publish'],
});

mountCrudRoutes(router, '/metrics', naacController.metrics, {
  permissions: ['naac.manage', 'naac.publish'],
  createRules: naacMetricRules,
});

mountCrudRoutes(router, '/documents', naacController.naacDocuments, {
  permissions: ['naac.manage', 'naac.publish', 'documents.manage'],
  upload: singleFile,
});

mountCrudRoutes(router, '/reports', naacController.reports, {
  permissions: ['naac.manage', 'naac.publish', 'iqac.manage'],
  upload: singleFile,
});

mountCrudRoutes(router, '/certificates', naacController.certificates, {
  permissions: ['naac.manage', 'naac.publish'],
  upload: singleFile,
});

module.exports = router;
