/**
 * gallery.validator.js — College Gallery validation rules
 */
const { body } = require('express-validator');
const { GALLERY_CATEGORIES } = require('../utils/constants');

const createGalleryRules = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ min: 3, max: 255 }),
  body('category')
    .trim()
    .notEmpty().withMessage('Category is required')
    .isIn(GALLERY_CATEGORIES).withMessage(`Category must be one of: ${GALLERY_CATEGORIES.join(', ')}`),
  body('departmentId').optional({ checkFalsy: true }).isInt({ min: 1 }),
  body('departmentName').optional().trim().isLength({ max: 150 }),
  body('description').optional().trim().isLength({ max: 2000 }),
  body('isActive').optional().isBoolean({ strict: false }),
];

const updateGalleryRules = [
  body('title').optional().trim().isLength({ min: 3, max: 255 }),
  body('category')
    .optional()
    .trim()
    .isIn(GALLERY_CATEGORIES).withMessage(`Category must be one of: ${GALLERY_CATEGORIES.join(', ')}`),
  body('departmentId').optional({ checkFalsy: true }).isInt({ min: 1 }),
  body('departmentName').optional().trim().isLength({ max: 150 }),
  body('description').optional().trim().isLength({ max: 2000 }),
  body('isActive').optional().isBoolean({ strict: false }),
];

module.exports = { createGalleryRules, updateGalleryRules };
