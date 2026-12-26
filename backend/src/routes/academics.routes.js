/**
 * academics.routes.js — Syllabus, Timetables, Academic Calendar, Exam Schedules, Prospectus, Fee Structure
 */
const { Router } = require('express');
const academicsController = require('../controllers/academics.controller');
const { mountCrudRoutes } = require('./crudRouteFactory');
const { mixedUpload } = require('../middlewares/upload');

const router = Router();
const singleFile = mixedUpload.single('file');

mountCrudRoutes(router, '/syllabus', academicsController.syllabus, {
  permission: 'academics.manage',
  upload: singleFile,
});

mountCrudRoutes(router, '/timetables', academicsController.timetables, {
  permission: 'academics.manage',
  upload: singleFile,
});

mountCrudRoutes(router, '/calendar', academicsController.calendar, {
  permission: 'academics.manage',
  upload: singleFile,
});

mountCrudRoutes(router, '/exams', academicsController.exams, {
  permission: 'academics.manage',
  upload: singleFile,
});

mountCrudRoutes(router, '/prospectus', academicsController.prospectus, {
  permissions: ['academics.manage', 'website.manage', 'enquiries.manage'],
  upload: singleFile,
});

mountCrudRoutes(router, '/fee-structure', academicsController.feeStructure, {
  permissions: ['academics.manage', 'governance.manage', 'enquiries.manage'],
  upload: singleFile,
});

mountCrudRoutes(router, '/student-downloads', academicsController.studentDownloads, {
  permissions: ['academics.manage', 'students.manage'],
  upload: singleFile,
});

module.exports = router;
