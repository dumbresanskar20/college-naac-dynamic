/**
 * iqac.routes.js — IQAC Members, Meetings, Minutes, ATRs, Activities, Best Practices, Distinctiveness & Audits
 */
const { Router } = require('express');
const iqacController = require('../controllers/iqac.controller');
const { mountCrudRoutes } = require('./crudRouteFactory');
const { imageUpload, mixedUpload } = require('../middlewares/upload');

const router = Router();
const singleFile = mixedUpload.single('file');
const meetingFiles = mixedUpload.fields([
  { name: 'noticeFile', maxCount: 1 },
  { name: 'file', maxCount: 1 },
]);
const activityFiles = mixedUpload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'docFile', maxCount: 1 },
]);

mountCrudRoutes(router, '/members', iqacController.members, {
  permission: 'iqac.manage',
  upload: imageUpload.single('photo'),
});

mountCrudRoutes(router, '/meetings', iqacController.meetings, {
  permission: 'iqac.manage',
  upload: meetingFiles,
});

mountCrudRoutes(router, '/minutes', iqacController.minutes, {
  permission: 'iqac.manage',
  upload: singleFile,
});

mountCrudRoutes(router, '/action-reports', iqacController.actionReports, {
  permission: 'iqac.manage',
  upload: singleFile,
});

mountCrudRoutes(router, '/activities', iqacController.activities, {
  permission: 'iqac.manage',
  upload: activityFiles,
});

mountCrudRoutes(router, '/best-practices', iqacController.bestPractices, {
  permissions: ['iqac.manage', 'naac.manage'],
  upload: activityFiles,
});

mountCrudRoutes(router, '/distinctiveness', iqacController.distinctiveness, {
  permissions: ['iqac.manage', 'naac.manage'],
  upload: activityFiles,
});

mountCrudRoutes(router, '/audits', iqacController.audits, {
  permissions: ['iqac.manage', 'governance.manage'],
  upload: singleFile,
});

module.exports = router;
