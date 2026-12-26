/**
 * infrastructure.routes.js — Campus Infrastructure & Laboratories CRUD
 */
const infrastructureController = require('../controllers/infrastructure.controller');
const { createCrudRouter } = require('./crudRouteFactory');
const { mixedUpload } = require('../middlewares/upload');

const uploadFields = mixedUpload.fields([
  { name: 'images', maxCount: 10 },
  { name: 'docFile', maxCount: 1 },
]);

module.exports = createCrudRouter(infrastructureController, {
  permissions: ['infrastructure.manage', 'naac.manage', 'academics.manage'],
  upload: uploadFields,
});
