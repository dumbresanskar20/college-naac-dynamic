/**
 * admission.validator.js — College Admission Enquiry validation rules
 */
const { body } = require('express-validator');
const { consentRule } = require('./common.validator');

const createAdmissionRules = [
  body('studentName')
    .trim()
    .notEmpty().withMessage('Student name is required')
    .isLength({ min: 2, max: 150 }).withMessage('Student name must be 2–150 characters'),

  body('mobileNumber')
    .optional()
    .trim()
    .matches(/^(\+91[\-\s]?)?[6-9]\d{9}$/).withMessage('Please enter a valid 10-digit mobile number'),

  body('phone')
    .optional()
    .trim()
    .matches(/^(\+91[\-\s]?)?[6-9]\d{9}$/).withMessage('Please enter a valid 10-digit mobile number'),

  body().custom((_, { req }) => {
    const mobile = req.body.mobileNumber || req.body.phone;
    if (!mobile || !String(mobile).trim()) {
      throw new Error('Mobile number is required');
    }
    return true;
  }),

  body('email')
    .trim()
    .notEmpty().withMessage('Email address is required')
    .isEmail().withMessage('Please enter a valid email address')
    .normalizeEmail(),

  body('city').optional().trim().isLength({ max: 120 }).withMessage('City cannot exceed 120 characters'),
  body('state').optional().trim().isLength({ max: 120 }).withMessage('State cannot exceed 120 characters'),

  body('interestedProgramme')
    .trim()
    .notEmpty().withMessage('Interested programme is required')
    .isLength({ min: 2, max: 200 }).withMessage('Programme name must be 2–200 characters'),

  body('previousQualification')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('Previous qualification cannot exceed 200 characters'),

  body('passingYear')
    .optional({ checkFalsy: true })
    .trim()
    .matches(/^\d{4}$/).withMessage('Passing year must be a 4-digit year'),

  body('message').optional().trim().isLength({ max: 2000 }).withMessage('Message cannot exceed 2000 characters'),
  consentRule('consentAccepted'),
];

const updateAdmissionStatusRules = [
  body('status')
    .optional()
    .trim()
    .isIn(['new', 'read', 'contacted', 'counselled', 'admitted', 'archived'])
    .withMessage('Invalid admission enquiry status'),

  body('adminNotes')
    .optional()
    .trim()
    .isLength({ max: 3000 }).withMessage('Admin notes cannot exceed 3000 characters'),
];

module.exports = { createAdmissionRules, updateAdmissionStatusRules };
