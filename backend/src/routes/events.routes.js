/**
 * events.routes.js — Upcoming College Events Routes
 */
const eventsController = require('../controllers/events.controller');
const { createCrudRouter } = require('./crudRouteFactory');
const { imageUpload } = require('../middlewares/upload');
const { createEventRules, updateEventRules } = require('../validators/events.validator');

module.exports = createCrudRouter(eventsController, {
  permissions: ['website.manage', 'academics.manage', 'students.manage'],
  upload: imageUpload.single('image'),
  createRules: createEventRules,
  updateRules: updateEventRules,
});
