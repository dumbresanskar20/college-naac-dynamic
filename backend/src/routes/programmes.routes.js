/**
 * programmes.routes.js — Academic Programmes (UG/PG/Diploma/Certificate)
 */
const { Router } = require('express');
const programmesController = require('../controllers/programmes.controller');
const { verifyToken, optionalAuth, requirePermission } = require('../middlewares/auth');
const { mixedUpload, verifyUploadedFiles } = require('../middlewares/upload');
const { idParamRule } = require('../validators/common.validator');
const validate = require('../middlewares/validator');

const router = Router();
const uploadFields = mixedUpload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'syllabusFile', maxCount: 1 },
]);

// Public
router.get('/', programmesController.listWithDepartments);
router.get('/detail/:codeOrId', optionalAuth, programmesController.getProgrammeDetail);

// Admin Protected
router.get('/all', verifyToken, requirePermission('academics.manage', 'naac.manage'), programmesController.getAllWithDepartments);
router.get('/:id(\\d+)', verifyToken, requirePermission('academics.manage', 'naac.manage'), idParamRule, validate, programmesController.getById);

// Public non-numeric slug/code fallback
router.get('/:codeOrId', optionalAuth, programmesController.getProgrammeDetail);

router.post(
  '/',
  verifyToken,
  requirePermission('academics.manage'),
  uploadFields,
  verifyUploadedFiles,
  programmesController.create
);

router.put(
  '/:id',
  verifyToken,
  requirePermission('academics.manage'),
  uploadFields,
  verifyUploadedFiles,
  idParamRule,
  validate,
  programmesController.update
);

router.delete('/:id', verifyToken, requirePermission('academics.manage'), idParamRule, validate, programmesController.remove);

module.exports = router;
