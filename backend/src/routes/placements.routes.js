/**
 * placements.routes.js — Placement Records, Training Activities, Internships & Aggregate Overview
 */
const { Router } = require('express');
const placementsController = require('../controllers/placements.controller');
const { mountCrudRoutes } = require('./crudRouteFactory');
const { mixedUpload } = require('../middlewares/upload');

const router = Router();
const singleFile = mixedUpload.single('file');
const trainingFiles = mixedUpload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'docFile', maxCount: 1 },
]);

router.get('/overview', placementsController.getOverview);

// Alias root / to aggregate placement statistics records
mountCrudRoutes(router, '/records', placementsController.records, {
  permissions: ['placements.manage', 'naac.manage'],
  upload: singleFile,
});

mountCrudRoutes(router, '/training', placementsController.training, {
  permissions: ['placements.manage'],
  upload: trainingFiles,
});

mountCrudRoutes(router, '/internships', placementsController.internships, {
  permissions: ['placements.manage', 'academics.manage'],
  upload: singleFile,
});

mountCrudRoutes(router, '/', placementsController.records, {
  permissions: ['placements.manage', 'naac.manage'],
  upload: singleFile,
});

module.exports = router;
