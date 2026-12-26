/**
 * documents.routes.js — Centralized Document Repository, Versioning & Public/Private File Serving
 */
const { Router } = require('express');
const documentsController = require('../controllers/documents.controller');
const { mountCrudRoutes } = require('./crudRouteFactory');
const { verifyToken, requirePermission } = require('../middlewares/auth');
const { mixedUpload, verifyUploadedFiles } = require('../middlewares/upload');
const { idParamRule } = require('../validators/common.validator');
const validate = require('../middlewares/validator');

const router = Router();

// Document Categories
mountCrudRoutes(router, '/categories', documentsController.categories, {
  permissions: ['documents.manage', 'naac.manage'],
});

// Public Published Document Listing & Stable Key Download
router.get('/', documentsController.listPublic);
router.get('/file/:documentKey', documentsController.downloadByKeyPublic);

// Admin Protected Operations
router.get('/all', verifyToken, requirePermission('documents.manage', 'naac.manage', 'iqac.manage'), documentsController.getAllAdmin);
router.post(
  '/batch',
  verifyToken,
  requirePermission('documents.manage', 'naac.manage'),
  mixedUpload.array('files', 15),
  verifyUploadedFiles,
  documentsController.createMultipleDocuments
);

router.get(
  '/:id/versions/:versionId/download',
  verifyToken,
  requirePermission('documents.manage', 'naac.manage', 'iqac.manage'),
  documentsController.downloadVersionAdmin
);
router.get(
  '/:id/download',
  verifyToken,
  requirePermission('documents.manage', 'naac.manage', 'iqac.manage'),
  idParamRule,
  validate,
  documentsController.downloadAdmin
);
router.get(
  '/:id',
  verifyToken,
  requirePermission('documents.manage', 'naac.manage', 'iqac.manage'),
  idParamRule,
  validate,
  documentsController.getByIdAdmin
);

router.post(
  '/',
  verifyToken,
  requirePermission('documents.manage', 'naac.manage', 'iqac.manage'),
  mixedUpload.single('file'),
  verifyUploadedFiles,
  documentsController.createDocument
);

router.put(
  '/:id',
  verifyToken,
  requirePermission('documents.manage', 'naac.manage', 'iqac.manage'),
  mixedUpload.single('file'),
  verifyUploadedFiles,
  idParamRule,
  validate,
  documentsController.updateDocument
);

router.delete(
  '/:id',
  verifyToken,
  requirePermission('documents.manage', 'naac.manage'),
  idParamRule,
  validate,
  documentsController.removeDocument
);

module.exports = router;
