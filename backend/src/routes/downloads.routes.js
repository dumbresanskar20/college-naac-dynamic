/**
 * downloads.routes.js — Student Downloads shortcut endpoint
 */
const academicsController = require('../controllers/academics.controller');
const { createCrudRouter } = require('./crudRouteFactory');
const { mixedUpload } = require('../middlewares/upload');

module.exports = createCrudRouter(academicsController.studentDownloads, {
  permissions: ['academics.manage', 'students.manage'],
  upload: mixedUpload.single('file'),
});
