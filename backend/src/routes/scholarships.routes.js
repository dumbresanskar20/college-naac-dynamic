/**
 * scholarships.routes.js — Scholarships & Financial Aid CRUD
 */
const scholarshipsController = require('../controllers/scholarships.controller');
const { createCrudRouter } = require('./crudRouteFactory');
const { mixedUpload } = require('../middlewares/upload');

module.exports = createCrudRouter(scholarshipsController, {
  permissions: ['students.manage', 'enquiries.manage'],
  upload: mixedUpload.single('file'),
});
