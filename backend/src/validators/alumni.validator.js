/**
 * alumni.validator.js — College Alumni Registration validation rules
 */
const { body } = require('express-validator');
const { consentRule } = require('./common.validator');

const createAlumniRules = [
  body('fullName').optional().trim().isLength({ min: 2, max: 150 }).withMessage('Full name must be 2–150 characters'),
  body('name').optional().trim().isLength({ min: 2, max: 150 }).withMessage('Full name must be 2–150 characters'),
  body().custom((_, { req }) => {
    const nm = req.body.fullName || req.body.name;
    if (!nm || String(nm).trim().length < 2) {
      throw new Error('Full name is required');
    }
    return true;
  }),

  body('programme').optional().trim().isLength({ max: 150 }),
  body('department').optional().trim().isLength({ max: 150 }),
  body('passingYear').optional().trim().isLength({ max: 30 }),
  body('graduationYear').optional().trim().isLength({ max: 30 }),

  body('email')
    .trim()
    .notEmpty().withMessage('Email address is required')
    .isEmail().withMessage('Please enter a valid email address')
    .normalizeEmail(),

  body('mobileNumber')
    .optional({ checkFalsy: true })
    .trim()
    .matches(/^(\+91[\-\s]?)?[6-9]\d{9}$/).withMessage('Please enter a valid 10-digit mobile number'),

  body('phone')
    .optional({ checkFalsy: true })
    .trim()
    .matches(/^(\+91[\-\s]?)?[6-9]\d{9}$/).withMessage('Please enter a valid 10-digit mobile number'),

  body('currentOrganization').optional().trim().isLength({ max: 255 }),
  body('designation').optional().trim().isLength({ max: 200 }),
  body('city').optional().trim().isLength({ max: 120 }),
  body('message').optional().trim().isLength({ max: 2000 }),
  consentRule('consentAccepted'),
];

module.exports = { createAlumniRules };
