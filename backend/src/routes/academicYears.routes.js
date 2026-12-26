/**
 * academicYears.routes.js — Academic Years CRUD
 */
const { createCrudRouter } = require('./crudRouteFactory');
const programmesController = require('../controllers/programmes.controller');

module.exports = createCrudRouter(programmesController.academicYears, {
  permission: 'academics.manage',
});
