/**
 * common.validator.js — Shared validation rules
 */
const { body, param } = require('express-validator');

const phoneRule = (field = 'phone', required = false) => {
  let chain = body(field).trim();
  if (required) {
    chain = chain.notEmpty().withMessage('Mobile / phone number is required');
  } else {
    chain = chain.optional({ values: 'falsy' });
  }
  return chain
    .matches(/^(\+91[\-\s]?)?[6-9]\d{9}$/)
    .withMessage('Please enter a valid 10-digit mobile number');
};

const emailRule = (field = 'email', required = true) => {
  let chain = body(field).trim().toLowerCase();
  if (required) {
    chain = chain.notEmpty().withMessage('Email address is required');
  } else {
    chain = chain.optional({ values: 'falsy' });
  }
  return chain.isEmail().withMessage('Please enter a valid email address');
};

const nameRule = (field = 'name', label = 'Name', required = true) => {
  let chain = body(field).trim();
  if (required) {
    chain = chain.notEmpty().withMessage(`${label} is required`);
  } else {
    chain = chain.optional({ values: 'falsy' });
  }
  return chain
    .isLength({ min: 2, max: 150 })
    .withMessage(`${label} must be between 2 and 150 characters`);
};

const messageRule = (field = 'message', maxLength = 3000, required = false) => {
  let chain = body(field).trim();
  if (required) {
    chain = chain.notEmpty().withMessage('Message is required');
  } else {
    chain = chain.optional({ values: 'falsy' });
  }
  return chain
    .isLength({ max: maxLength })
    .withMessage(`Text cannot exceed ${maxLength} characters`);
};

const consentRule = (field = 'consentAccepted') =>
  body(field)
    .custom((val) => val === true || val === 'true' || val === 'on' || val === 1 || val === '1')
    .withMessage('Consent acknowledgement is required to submit this form.');

const idParamRule = [
  param('id').isInt({ min: 1 }).withMessage('Valid numeric ID is required'),
];

module.exports = {
  phoneRule,
  emailRule,
  nameRule,
  messageRule,
  consentRule,
  idParamRule,
};
