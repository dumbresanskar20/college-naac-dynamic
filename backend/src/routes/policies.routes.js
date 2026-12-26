/**
 * policies.routes.js — Institutional Policies CRUD
 */
const policiesController = require('../controllers/policies.controller');
const { createCrudRouter } = require('./crudRouteFactory');
const { mixedUpload } = require('../middlewares/upload');

module.exports = createCrudRouter(policiesController, {
  permissions: ['governance.manage', 'naac.manage', 'iqac.manage'],
  upload: mixedUpload.single('file'),
});
