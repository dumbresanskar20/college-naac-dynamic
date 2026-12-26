/**
 * news.validator.js — Validation rules for announcements, ticker, circulars, holidays
 */
const { body } = require('express-validator');

const createAnnouncementRules = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ min: 3, max: 255 }),
  body('content').trim().notEmpty().withMessage('Content is required').isLength({ min: 5, max: 5000 }),
  body('category').optional().trim().isLength({ max: 60 }),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  body('isActive').optional().isBoolean({ strict: false }),
  body('expiresAt').optional({ checkFalsy: true }).isISO8601().withMessage('Expiry date must be a valid date'),
];

const updateAnnouncementRules = [
  body('title').optional().trim().isLength({ min: 3, max: 255 }),
  body('content').optional().trim().isLength({ min: 5, max: 5000 }),
  body('category').optional().trim().isLength({ max: 60 }),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  body('isActive').optional().isBoolean({ strict: false }),
  body('expiresAt').optional({ checkFalsy: true }).isISO8601().withMessage('Expiry date must be a valid date'),
];

const createTickerRules = [
  body('text').trim().notEmpty().withMessage('Ticker text is required').isLength({ min: 3, max: 300 }),
  body('link')
    .optional({ checkFalsy: true })
    .trim()
    .if((value) => !/^\/(?![\/\\])[^\s\\]*$/.test(value) && !/^[a-zA-Z0-9_-]+\.html([#?].*)?$/.test(value))
    .isURL().withMessage('Link must be a valid URL or page path'),
  body('isActive').optional().isBoolean({ strict: false }),
  body('order').optional().isInt({ min: 0, max: 999 }),
  body('orderNum').optional().isInt({ min: 0, max: 999 }),
];

const updateTickerRules = [
  body('text').optional().trim().isLength({ min: 3, max: 300 }),
  body('link')
    .optional({ checkFalsy: true })
    .trim()
    .if((value) => !/^\/(?![\/\\])[^\s\\]*$/.test(value) && !/^[a-zA-Z0-9_-]+\.html([#?].*)?$/.test(value))
    .isURL().withMessage('Link must be a valid URL or page path'),
  body('isActive').optional().isBoolean({ strict: false }),
  body('order').optional().isInt({ min: 0, max: 999 }),
  body('orderNum').optional().isInt({ min: 0, max: 999 }),
];

const createCircularRules = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ min: 3, max: 255 }),
  body('description').optional().trim().isLength({ max: 3000 }),
  body('date').optional({ checkFalsy: true }).isISO8601().withMessage('Date must be valid'),
  body('isActive').optional().isBoolean({ strict: false }),
];

const updateCircularRules = [
  body('title').optional().trim().isLength({ min: 3, max: 255 }),
  body('description').optional().trim().isLength({ max: 3000 }),
  body('date').optional({ checkFalsy: true }).isISO8601().withMessage('Date must be valid'),
  body('isActive').optional().isBoolean({ strict: false }),
];

const createHolidayRules = [
  body('title').trim().notEmpty().withMessage('Holiday name is required').isLength({ min: 2, max: 255 }),
  body('date').notEmpty().withMessage('Holiday date is required').isISO8601().withMessage('Date must be valid'),
  body('description').optional().trim().isLength({ max: 500 }),
  body('type').optional().isIn(['national', 'regional', 'college', 'exam', 'holiday']),
];

const updateHolidayRules = [
  body('title').optional().trim().isLength({ min: 2, max: 255 }),
  body('date').optional({ checkFalsy: true }).isISO8601().withMessage('Date must be valid'),
  body('description').optional().trim().isLength({ max: 500 }),
  body('type').optional().isIn(['national', 'regional', 'college', 'exam', 'holiday']),
];

module.exports = {
  createAnnouncementRules, updateAnnouncementRules,
  createTickerRules, updateTickerRules,
  createCircularRules, updateCircularRules,
  createHolidayRules, updateHolidayRules,
};
