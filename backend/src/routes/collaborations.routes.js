/**
 * collaborations.routes.js — MoUs and Institutional Collaborations
 */
const collaborationsController = require('../controllers/collaborations.controller');
const { createCrudRouter } = require('./crudRouteFactory');
const { mixedUpload } = require('../middlewares/upload');

const uploadFields = mixedUpload.fields([
  { name: 'file', maxCount: 1 },
  { name: 'images', maxCount: 10 },
]);

module.exports = createCrudRouter(collaborationsController, {
  permissions: ['research.manage', 'naac.manage', 'iqac.manage'],
  upload: uploadFields,
});
