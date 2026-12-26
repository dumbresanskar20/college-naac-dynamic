/**
 * gallery.routes.js — College Gallery Albums Routes
 */
const galleryController = require('../controllers/gallery.controller');
const { createCrudRouter } = require('./crudRouteFactory');
const { imageUpload } = require('../middlewares/upload');
const { createGalleryRules, updateGalleryRules } = require('../validators/gallery.validator');

module.exports = createCrudRouter(galleryController, {
  permissions: ['website.manage', 'students.manage'],
  upload: imageUpload.any(),
  createRules: createGalleryRules,
  updateRules: updateGalleryRules,
});
