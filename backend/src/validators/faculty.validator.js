/**
 * faculty.validator.js — College Faculty & Staff validation rules
 */
const { body } = require('express-validator');

const createFacultyRules = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ min: 2, max: 150 }),
  body('designation').trim().notEmpty().withMessage('Designation is required').isLength({ min: 2, max: 150 }),
  body('staffCategory').optional().isIn(['teaching', 'non_teaching', 'visiting']),
  body('department').optional().trim().isLength({ max: 150 }),
  body('departmentId').optional({ checkFalsy: true }).isInt({ min: 1 }),
  body('qualification').optional().trim().isLength({ max: 255 }),
  body('specialization').optional().trim().isLength({ max: 255 }),
  body('teachingExperience').optional().trim().isLength({ max: 100 }),
  body('industryExperience').optional().trim().isLength({ max: 100 }),
  body('researchExperience').optional().trim().isLength({ max: 100 }),
  body('experience').optional().trim().isLength({ max: 100 }),
  body('biography').optional().trim().isLength({ max: 4000 }),
  body('researchInterests').optional().trim().isLength({ max: 2000 }),
  body('email').optional({ checkFalsy: true }).trim().isEmail().withMessage('Please enter a valid email'),
  body('order').optional().isInt({ min: 0, max: 9999 }),
  body('orderNum').optional().isInt({ min: 0, max: 9999 }),
  body('isActive').optional().isBoolean({ strict: false }),
];

const updateFacultyRules = [
  body('name').optional().trim().isLength({ min: 2, max: 150 }),
  body('designation').optional().trim().isLength({ min: 2, max: 150 }),
  body('staffCategory').optional().isIn(['teaching', 'non_teaching', 'visiting']),
  body('department').optional().trim().isLength({ max: 150 }),
  body('departmentId').optional({ checkFalsy: true }).isInt({ min: 1 }),
  body('qualification').optional().trim().isLength({ max: 255 }),
  body('specialization').optional().trim().isLength({ max: 255 }),
  body('teachingExperience').optional().trim().isLength({ max: 100 }),
  body('industryExperience').optional().trim().isLength({ max: 100 }),
  body('researchExperience').optional().trim().isLength({ max: 100 }),
  body('experience').optional().trim().isLength({ max: 100 }),
  body('biography').optional().trim().isLength({ max: 4000 }),
  body('researchInterests').optional().trim().isLength({ max: 2000 }),
  body('email').optional({ checkFalsy: true }).trim().isEmail().withMessage('Please enter a valid email'),
  body('order').optional().isInt({ min: 0, max: 9999 }),
  body('orderNum').optional().isInt({ min: 0, max: 9999 }),
  body('isActive').optional().isBoolean({ strict: false }),
];

module.exports = { createFacultyRules, updateFacultyRules };
