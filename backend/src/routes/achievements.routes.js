/**
 * achievements.routes.js — Student & Faculty Achievements Routes
 */
const { Router } = require('express');
const achievementsController = require('../controllers/achievements.controller');
const { verifyToken, requirePermission } = require('../middlewares/auth');
const { imageUpload, verifyUploadedFiles } = require('../middlewares/upload');
const { createAchievementRules, updateAchievementRules } = require('../validators/achievements.validator');
const { idParamRule } = require('../validators/common.validator');
const validate = require('../middlewares/validator');

const router = Router();

router.get('/', achievementsController.listAchievements);

router.get('/all', verifyToken, requirePermission('students.manage'), achievementsController.getAllAchievements);
router.get('/:id', verifyToken, requirePermission('students.manage'), idParamRule, validate, achievementsController.getAchievementById);

router.post(
  '/',
  verifyToken,
  requirePermission('students.manage'),
  imageUpload.single('image'),
  verifyUploadedFiles,
  createAchievementRules,
  validate,
  achievementsController.createAchievement
);

router.put(
  '/:id',
  verifyToken,
  requirePermission('students.manage'),
  imageUpload.single('image'),
  verifyUploadedFiles,
  idParamRule,
  updateAchievementRules,
  validate,
  achievementsController.updateAchievement
);

router.delete('/:id', verifyToken, requirePermission('students.manage'), idParamRule, validate, achievementsController.deleteAchievement);

module.exports = router;
