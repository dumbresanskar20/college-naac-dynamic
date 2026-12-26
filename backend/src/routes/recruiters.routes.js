/**
 * recruiters.routes.js — Placement Recruiters CRUD
 */
const recruitersController = require('../controllers/recruiters.controller');
const { createCrudRouter } = require('./crudRouteFactory');
const { imageUpload } = require('../middlewares/upload');

module.exports = createCrudRouter(recruitersController, {
  permissions: ['placements.manage'],
  upload: imageUpload.single('logo'),
});
