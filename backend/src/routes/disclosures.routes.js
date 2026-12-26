/**
 * disclosures.routes.js — Mandatory Disclosures, Affiliations, Approvals & NIRF CRUD
 */
const disclosuresController = require('../controllers/disclosures.controller');
const { createCrudRouter } = require('./crudRouteFactory');
const { mixedUpload } = require('../middlewares/upload');

module.exports = createCrudRouter(disclosuresController, {
  permissions: ['governance.manage', 'naac.manage', 'iqac.manage'],
  upload: mixedUpload.single('file'),
});
