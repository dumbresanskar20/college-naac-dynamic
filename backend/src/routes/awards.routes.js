/**
 * awards.routes.js — Institutional & Faculty Awards Routes
 */
const { Router } = require('express');
const achievementsController = require('../controllers/achievements.controller');
const { verifyToken, requirePermission } = require('../middlewares/auth');
const { imageUpload, verifyUploadedFiles } = require('../middlewares/upload');
const { createAwardRules, updateAwardRules } = require('../validators/achievements.validator');
const { idParamRule } = require('../validators/common.validator');
const validate = require('../middlewares/validator');

const router = Router();

router.get('/', achievementsController.listAwards);

router.get('/all', verifyToken, requirePermission('students.manage'), achievementsController.getAllAwards);
router.get('/:id', verifyToken, requirePermission('students.manage'), idParamRule, validate, achievementsController.getAwardById);

router.post(
  '/',
  verifyToken,
  requirePermission('students.manage'),
  imageUpload.single('image'),
  verifyUploadedFiles,
  createAwardRules,
  validate,
  achievementsController.createAward
);

router.put(
  '/:id',
  verifyToken,
  requirePermission('students.manage'),
  imageUpload.single('image'),
  verifyUploadedFiles,
  idParamRule,
  updateAwardRules,
  validate,
  achievementsController.updateAward
);

router.delete('/:id', verifyToken, requirePermission('students.manage'), idParamRule, validate, achievementsController.deleteAward);

module.exports = router;
