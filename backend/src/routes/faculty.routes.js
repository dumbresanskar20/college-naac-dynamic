/**
 * faculty.routes.js — College Teaching Faculty & Staff CRUD
 */
const { Router } = require('express');
const facultyController = require('../controllers/faculty.controller');
const { verifyToken, requirePermission } = require('../middlewares/auth');
const { mixedUpload, verifyUploadedFiles } = require('../middlewares/upload');
const { createFacultyRules, updateFacultyRules } = require('../validators/faculty.validator');
const { idParamRule } = require('../validators/common.validator');
const validate = require('../middlewares/validator');

const router = Router();
const uploadFields = mixedUpload.fields([
  { name: 'photo', maxCount: 1 },
  { name: 'profileDoc', maxCount: 1 },
]);

router.get('/', facultyController.listFaculty);

router.get('/all', verifyToken, requirePermission('academics.manage'), facultyController.getAllFaculty);
router.get('/:id', verifyToken, requirePermission('academics.manage'), idParamRule, validate, facultyController.getFacultyById);

router.post(
  '/',
  verifyToken,
  requirePermission('academics.manage'),
  uploadFields,
  verifyUploadedFiles,
  createFacultyRules,
  validate,
  facultyController.createFaculty
);

router.put(
  '/:id',
  verifyToken,
  requirePermission('academics.manage'),
  uploadFields,
  verifyUploadedFiles,
  idParamRule,
  updateFacultyRules,
  validate,
  facultyController.updateFaculty
);

router.delete('/:id', verifyToken, requirePermission('academics.manage'), idParamRule, validate, facultyController.deleteFaculty);

module.exports = router;
