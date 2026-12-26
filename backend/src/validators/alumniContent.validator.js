/**
 * alumniContent.validator.js — Validation rules for Alumni content endpoints
 */
const { body } = require('express-validator');

const createAlumniStoryRules = [
  body('title')
    .trim()
    .notEmpty().withMessage('Title is required')
    .isLength({ min: 3, max: 255 }).withMessage('Title must be 3–255 characters'),

  body('entryType')
    .optional()
    .trim()
    .isIn(['committee', 'activity', 'achievement', 'contribution', 'testimonial', 'report', 'story']),

  body('description').optional().trim().isLength({ max: 10000 }),
  body('content').optional().trim().isLength({ max: 10000 }),
  body('alumniName').optional().trim().isLength({ max: 200 }),
  body('author').optional().trim().isLength({ max: 200 }),
  body('batchYear').optional().trim().isLength({ max: 40 }),
  body('batch').optional().trim().isLength({ max: 40 }),
  body('programmeDept').optional().trim().isLength({ max: 150 }),
  body('designationOrg').optional().trim().isLength({ max: 255 }),
  body('isPublished').optional().isBoolean({ strict: false }),
  body('isActive').optional().isBoolean({ strict: false }),
];

const updateAlumniStoryRules = [
  body('title').optional().trim().isLength({ min: 3, max: 255 }),
  body('entryType')
    .optional()
    .trim()
    .isIn(['committee', 'activity', 'achievement', 'contribution', 'testimonial', 'report', 'story']),
  body('description').optional().trim().isLength({ max: 10000 }),
  body('content').optional().trim().isLength({ max: 10000 }),
  body('alumniName').optional().trim().isLength({ max: 200 }),
  body('author').optional().trim().isLength({ max: 200 }),
  body('batchYear').optional().trim().isLength({ max: 40 }),
  body('batch').optional().trim().isLength({ max: 40 }),
  body('programmeDept').optional().trim().isLength({ max: 150 }),
  body('designationOrg').optional().trim().isLength({ max: 255 }),
  body('isPublished').optional().isBoolean({ strict: false }),
  body('isActive').optional().isBoolean({ strict: false }),
];

const createAlumniEventRules = [
  body('title')
    .trim()
    .notEmpty().withMessage('Event title is required')
    .isLength({ min: 3, max: 255 }),
  body('description')
    .trim()
    .notEmpty().withMessage('Description is required')
    .isLength({ min: 5, max: 5000 }),
  body('eventDate').optional({ checkFalsy: true }).isISO8601(),
  body('date').optional({ checkFalsy: true }).isISO8601(),
  body().custom((val, { req }) => {
    if (!req.body.eventDate && !req.body.date) throw new Error('Event date is required');
    return true;
  }),
  body('venue').optional().trim().isLength({ max: 255 }),
  body('isActive').optional().isBoolean({ strict: false }),
];

const updateAlumniEventRules = [
  body('title').optional().trim().isLength({ min: 3, max: 255 }),
  body('description').optional().trim().isLength({ min: 5, max: 5000 }),
  body('eventDate').optional({ checkFalsy: true }).isISO8601(),
  body('date').optional({ checkFalsy: true }).isISO8601(),
  body('venue').optional().trim().isLength({ max: 255 }),
  body('isActive').optional().isBoolean({ strict: false }),
];

module.exports = {
  createAlumniStoryRules,
  updateAlumniStoryRules,
  createAlumniEventRules,
  updateAlumniEventRules,
};
