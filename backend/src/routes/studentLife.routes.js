/**
 * studentLife.routes.js — Campus Life, NSS, NCC, Sports, Cultural, Industrial Visits & Extension Routes
 */
const studentLifeController = require('../controllers/studentLife.controller');
const { createCrudRouter } = require('./crudRouteFactory');
const { mixedUpload } = require('../middlewares/upload');
const { createStudentLifeRules, updateStudentLifeRules } = require('../validators/studentLife.validator');

const uploadFields = mixedUpload.fields([
  { name: 'images', maxCount: 10 },
  { name: 'docFile', maxCount: 1 },
]);

module.exports = createCrudRouter(studentLifeController, {
  permissions: ['students.manage', 'naac.manage'],
  upload: uploadFields,
  createRules: createStudentLifeRules,
  updateRules: updateStudentLifeRules,
});
