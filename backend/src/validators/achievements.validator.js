/**
 * achievements.validator.js — College Student & Faculty Achievements and Awards validation
 */
const { body } = require('express-validator');

const ACHIEVEMENT_CATEGORIES = ['academic', 'research', 'sports', 'cultural', 'innovation', 'award', 'other'];

const createAchievementRules = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ min: 3, max: 255 }),
  body('description').trim().notEmpty().withMessage('Description is required').isLength({ min: 5, max: 3000 }),
  body('recipientType').optional().isIn(['student', 'faculty']),
  body('studentName').optional().trim().isLength({ max: 255 }),
  body('departmentName').optional().trim().isLength({ max: 150 }),
  body('programmeSemester').optional().trim().isLength({ max: 120 }),
  body('category').optional().isIn(ACHIEVEMENT_CATEGORIES),
  body('isActive').optional().isBoolean({ strict: false }),
];

const updateAchievementRules = [
  body('title').optional().trim().isLength({ min: 3, max: 255 }),
  body('description').optional().trim().isLength({ min: 5, max: 3000 }),
  body('recipientType').optional().isIn(['student', 'faculty']),
  body('studentName').optional().trim().isLength({ max: 255 }),
  body('departmentName').optional().trim().isLength({ max: 150 }),
  body('programmeSemester').optional().trim().isLength({ max: 120 }),
  body('category').optional().isIn(ACHIEVEMENT_CATEGORIES),
  body('isActive').optional().isBoolean({ strict: false }),
];

const createAwardRules = [
  body('title').trim().notEmpty().withMessage('Award title is required').isLength({ min: 3, max: 255 }),
  body('description').optional().trim().isLength({ max: 3000 }),
  body('isActive').optional().isBoolean({ strict: false }),
];

const updateAwardRules = [
  body('title').optional().trim().isLength({ min: 3, max: 255 }),
  body('description').optional().trim().isLength({ max: 3000 }),
  body('isActive').optional().isBoolean({ strict: false }),
];

module.exports = {
  createAchievementRules,
  updateAchievementRules,
  createAwardRules,
  updateAwardRules,
};
