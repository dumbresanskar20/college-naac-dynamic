/**
 * committees.routes.js — Committees & Cells, Members & Public/Private Reports
 */
const { Router } = require('express');
const committeesController = require('../controllers/committees.controller');
const { mountCrudRoutes } = require('./crudRouteFactory');
const { verifyToken, optionalAuth, requirePermission } = require('../middlewares/auth');
const { mixedUpload, verifyUploadedFiles } = require('../middlewares/upload');
const { idParamRule } = require('../validators/common.validator');
const validate = require('../middlewares/validator');

const router = Router();
const singleFile = mixedUpload.single('file');

// Sub-resources FIRST before :slugOrId wildcard
mountCrudRoutes(router, '/members', committeesController.members, {
  permissions: ['committees.manage', 'governance.manage'],
});

mountCrudRoutes(router, '/reports', committeesController.reports, {
  permissions: ['committees.manage', 'governance.manage', 'iqac.manage'],
  upload: singleFile,
});

// Public listing & reusable detail page API
router.get('/', committeesController.list);
router.get('/detail/:slugOrId', optionalAuth, committeesController.getCommitteeDetail);

// Admin Protected
router.get('/all', verifyToken, requirePermission('committees.manage', 'governance.manage'), committeesController.getAll);
router.get('/:id(\\d+)', verifyToken, requirePermission('committees.manage', 'governance.manage'), idParamRule, validate, committeesController.getById);

// Public non-numeric slug fallback
router.get('/:slugOrId', optionalAuth, committeesController.getCommitteeDetail);

router.post(
  '/',
  verifyToken,
  requirePermission('committees.manage', 'governance.manage'),
  singleFile,
  verifyUploadedFiles,
  committeesController.create
);

router.put(
  '/:id',
  verifyToken,
  requirePermission('committees.manage', 'governance.manage'),
  singleFile,
  verifyUploadedFiles,
  idParamRule,
  validate,
  committeesController.update
);

router.delete(
  '/:id',
  verifyToken,
  requirePermission('committees.manage', 'governance.manage'),
  idParamRule,
  validate,
  committeesController.remove
);

module.exports = router;
