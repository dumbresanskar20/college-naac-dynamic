/**
 * semesters.routes.js — Semesters CRUD
 */
const { createCrudRouter } = require('./crudRouteFactory');
const programmesController = require('../controllers/programmes.controller');

module.exports = createCrudRouter(programmesController.semesters, {
  permission: 'academics.manage',
});
