/**
 * research.routes.js — Research Publications, Projects, Grants, Patents & Research Activities
 */
const { Router } = require('express');
const researchController = require('../controllers/research.controller');
const { mountCrudRoutes } = require('./crudRouteFactory');
const { mixedUpload } = require('../middlewares/upload');

const router = Router();
const singleFile = mixedUpload.single('file');
const activityFiles = mixedUpload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'docFile', maxCount: 1 },
]);

router.get('/overview', researchController.getOverview);

mountCrudRoutes(router, '/publications', researchController.publications, {
  permissions: ['research.manage', 'naac.manage'],
  upload: singleFile,
});

mountCrudRoutes(router, '/projects', researchController.projects, {
  permissions: ['research.manage', 'naac.manage'],
  upload: singleFile,
});

mountCrudRoutes(router, '/grants', researchController.grants, {
  permissions: ['research.manage', 'naac.manage'],
  upload: singleFile,
});

mountCrudRoutes(router, '/patents', researchController.patents, {
  permissions: ['research.manage', 'naac.manage'],
  upload: singleFile,
});

mountCrudRoutes(router, '/activities', researchController.activities, {
  permissions: ['research.manage', 'naac.manage'],
  upload: activityFiles,
});

module.exports = router;
