/**
 * academics.validator.js — Validation rules for College Academic Documents (syllabus, timetable, calendar, exams, prospectus, fee structure, downloads)
 */
const { body } = require('express-validator');

const phonePattern = /^\+?(?:[ ().-]*\d){7,15}$/;

// Older department records used "Location | Tel: number" in the same column.
function departmentPhone(contactInfo) {
  const number = String(contactInfo || '').split(/\||\/|\b(?:tel|phone|mobile)\s*:/i).pop().trim();
  return phonePattern.test(number) ? number : '';
}

const departmentPhoneRule = body('contactInfo')
  .optional({ values: 'null' })
  .custom((value) => typeof value === 'string' && (!value.trim() || phonePattern.test(value.trim())))
  .withMessage('Enter a phone number with 7 to 15 digits, or leave Phone blank.');

const baseDocRules = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ min: 2, max: 255 }),
  body('description').optional().trim().isLength({ max: 5000 }),
  body('departmentId').optional({ checkFalsy: true }).isInt({ min: 1 }),
  body('programmeId').optional({ checkFalsy: true }).isInt({ min: 1 }),
  body('academicYear').optional().trim().isLength({ max: 40 }),
  body('semester').optional().trim().isLength({ max: 60 }),
  body('isActive').optional().isBoolean({ strict: false }),
];

const baseUpdateDocRules = [
  body('title').optional().trim().isLength({ min: 2, max: 255 }),
  body('description').optional().trim().isLength({ max: 5000 }),
  body('departmentId').optional({ checkFalsy: true }).isInt({ min: 1 }),
  body('programmeId').optional({ checkFalsy: true }).isInt({ min: 1 }),
  body('academicYear').optional().trim().isLength({ max: 40 }),
  body('semester').optional().trim().isLength({ max: 60 }),
  body('isActive').optional().isBoolean({ strict: false }),
];

const createCalendarRules = [
  ...baseDocRules,
  body('eventDate').notEmpty().withMessage('Event date is required').isISO8601().withMessage('Valid date is required'),
];

const updateCalendarRules = [
  ...baseUpdateDocRules,
  body('eventDate').optional({ checkFalsy: true }).isISO8601().withMessage('Valid date is required'),
];

const createExamRules = [
  ...baseDocRules,
  body('examType').optional().trim().isLength({ max: 80 }),
  body('eventDate').optional({ checkFalsy: true }).isISO8601().withMessage('Valid date is required'),
];

const updateExamRules = [
  ...baseUpdateDocRules,
  body('examType').optional().trim().isLength({ max: 80 }),
  body('eventDate').optional({ checkFalsy: true }).isISO8601().withMessage('Valid date is required'),
];

module.exports = {
  departmentPhone,
  departmentPhoneRule,
  baseDocRules,
  baseUpdateDocRules,
  createCalendarRules,
  updateCalendarRules,
  createExamRules,
  updateExamRules,
};
