/**
 * events.validator.js — Validation rules for upcoming college events endpoints
 */
const { body } = require('express-validator');

const createEventRules = [
  body('title')
    .trim()
    .notEmpty().withMessage('Event title is required')
    .isLength({ min: 3, max: 255 }).withMessage('Title must be 3–255 characters'),

  body('description')
    .trim()
    .notEmpty().withMessage('Description is required')
    .isLength({ min: 5, max: 5000 }).withMessage('Description must be 5–5000 characters'),

  body('type').optional().trim().isLength({ max: 60 }),
  body('departmentId').optional({ checkFalsy: true }).isInt({ min: 1 }),

  body('eventDate')
    .optional({ checkFalsy: true })
    .isISO8601().withMessage('eventDate must be a valid ISO 8601 date'),

  body('date')
    .optional({ checkFalsy: true })
    .isISO8601().withMessage('date must be a valid ISO 8601 date'),

  body().custom((val, { req }) => {
    if (!req.body.eventDate && !req.body.date) {
      throw new Error('Event date is required');
    }
    return true;
  }),

  body('eventTime').optional().trim().isLength({ max: 60 }),
  body('time').optional().trim().isLength({ max: 60 }),
  body('venue').optional().trim().isLength({ max: 255 }),
  body('isActive').optional().isBoolean({ strict: false }),
];

const updateEventRules = [
  body('title').optional().trim().isLength({ min: 3, max: 255 }),
  body('description').optional().trim().isLength({ min: 5, max: 5000 }),
  body('type').optional().trim().isLength({ max: 60 }),
  body('departmentId').optional({ checkFalsy: true }).isInt({ min: 1 }),
  body('eventDate').optional({ checkFalsy: true }).isISO8601().withMessage('eventDate must be valid ISO 8601'),
  body('date').optional({ checkFalsy: true }).isISO8601().withMessage('date must be valid ISO 8601'),
  body('eventTime').optional().trim().isLength({ max: 60 }),
  body('time').optional().trim().isLength({ max: 60 }),
  body('venue').optional().trim().isLength({ max: 255 }),
  body('isActive').optional().isBoolean({ strict: false }),
];

module.exports = { createEventRules, updateEventRules };
