/**
 * portal.validator.js — Validation rules for Feedback, Grievances, Users, NAAC & Core College APIs
 */
const { body } = require('express-validator');
const { consentRule } = require('./common.validator');
const { isDashboardRole } = require('../utils/rbac');
const { GRIEVANCE_STATUSES } = require('../utils/constants');

const submitFeedbackRules = [
  body('stakeholderType')
    .trim()
    .notEmpty().withMessage('Stakeholder type is required')
    .isIn(['student', 'faculty', 'alumni', 'employer']).withMessage('Invalid stakeholder type'),

  body('academicYear')
    .trim()
    .notEmpty().withMessage('Academic year is required')
    .isLength({ max: 40 }).withMessage('Academic year cannot exceed 40 characters'),

  body('departmentId').optional({ checkFalsy: true }).isInt({ min: 1 }),
  body('departmentName').optional().trim().isLength({ max: 150 }),
  body('programmeName').optional().trim().isLength({ max: 150 }),
  body('respondentName').optional().trim().isLength({ max: 200 }),
  body('respondentEmail').optional({ checkFalsy: true }).trim().isEmail().withMessage('Invalid email address'),
  body('organizationName').optional().trim().isLength({ max: 200 }),

  body('ratings').custom((val) => {
    const obj = typeof val === 'string' ? JSON.parse(val) : val;
    if (!obj || typeof obj !== 'object' || Object.keys(obj).length === 0) {
      throw new Error('At least one rating response is required.');
    }
    for (const score of Object.values(obj)) {
      const n = Number(score);
      if (Number.isNaN(n) || n < 1 || n > 5) {
        throw new Error('All rating values must be between 1 and 5.');
      }
    }
    return true;
  }),

  body('suggestions').optional().trim().isLength({ max: 3000 }),
  consentRule('consentAccepted'),
];

const submitGrievanceRules = [
  body('category')
    .trim()
    .notEmpty().withMessage('Grievance category is required')
    .isLength({ max: 100 }),

  body('isAnonymous').optional().isBoolean({ strict: false }),
  body('complainantName').optional().trim().isLength({ max: 200 }),
  body('contactEmail').optional({ checkFalsy: true }).trim().isEmail().withMessage('Please enter a valid contact email'),
  body('contactPhone').optional({ checkFalsy: true }).trim().isLength({ min: 7, max: 30 }),
  body('departmentId').optional({ checkFalsy: true }).isInt({ min: 1 }),
  body('departmentName').optional().trim().isLength({ max: 150 }),

  body('description')
    .trim()
    .notEmpty().withMessage('Grievance description is required')
    .isLength({ min: 15, max: 4000 }).withMessage('Description must be 15–4000 characters'),

  consentRule('consentAccepted'),
];

const updateGrievanceRules = [
  body('status')
    .optional()
    .trim()
    .isIn(GRIEVANCE_STATUSES).withMessage(`Status must be one of: ${GRIEVANCE_STATUSES.join(', ')}`),
  body('assignedToUserId').optional({ checkFalsy: true }).isInt({ min: 1 }),
  body('assignedToName').optional().trim().isLength({ max: 200 }),
  body('resolutionNotes').optional().trim().isLength({ max: 4000 }),
];

const createUserRules = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ min: 2, max: 255 }),
  body('email').trim().notEmpty().withMessage('Email is required').isEmail().normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required').isLength({ min: 8, max: 72 }).withMessage('Password must be 8–72 characters'),
  body('role').trim().notEmpty().custom((val) => {
    if (!isDashboardRole(val)) throw new Error('Invalid dashboard role');
    return true;
  }),
  body('departmentId').optional({ checkFalsy: true }).isInt({ min: 1 }),
  body('designation').optional().trim().isLength({ max: 150 }),
];

const updateUserRules = [
  body('name').optional().trim().isLength({ min: 2, max: 255 }),
  body('email').optional().trim().isEmail().normalizeEmail(),
  body('password').optional({ checkFalsy: true }).isLength({ min: 8, max: 72 }).withMessage('Password must be 8–72 characters'),
  body('role').optional().trim().custom((val) => {
    if (!isDashboardRole(val)) throw new Error('Invalid dashboard role');
    return true;
  }),
  body('departmentId').optional({ checkFalsy: true }).isInt({ min: 1 }),
  body('designation').optional().trim().isLength({ max: 150 }),
  body('isActive').optional().isBoolean({ strict: false }),
];

const naacMetricRules = [
  body('frameworkId').notEmpty().withMessage('Framework is required').isInt({ min: 1 }),
  body('criterionId').notEmpty().withMessage('Criterion / Attribute is required').isInt({ min: 1 }),
  body('metricNumber').trim().notEmpty().withMessage('Metric number is required').isLength({ max: 60 }),
  body('metricTitle').trim().notEmpty().withMessage('Metric title is required').isLength({ min: 3, max: 500 }),
  body('publicationStatus').optional().isIn(['draft', 'under_review', 'published', 'archived']),
];

module.exports = {
  submitFeedbackRules,
  submitGrievanceRules,
  updateGrievanceRules,
  createUserRules,
  updateUserRules,
  naacMetricRules,
};
