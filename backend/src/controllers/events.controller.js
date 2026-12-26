/**
 * events.controller.js — Upcoming College Events Controller
 */
const { createCrudController } = require('../services/crudFactory');
const { TABLES } = require('../utils/constants');

module.exports = createCrudController({
  table: TABLES.UPCOMING_EVENTS,
  moduleName: 'upcoming_events',
  label: 'Event',
  defaultOrderBy: 'eventDate',
  defaultOrder: 'asc',
  queryFilters: ['type', 'departmentId'],
  searchFields: ['title', 'type', 'venue', 'description'],
  allowedFields: [
    'title', 'type', 'departmentId', 'eventDate', 'eventTime', 'venue', 'description', 'isActive',
  ],
  fieldAliases: { date: 'eventDate', time: 'eventTime' },
  intFields: ['departmentId'],
  booleanFields: ['isActive'],
  nullableFields: ['departmentId'],
  singleImage: { inputName: 'image', urlField: 'imageUrl', publicIdField: 'cloudinaryPublicId', folder: 'events' },
  afterFormat: (item) => ({
    ...item,
    date: item.eventDate || item.date,
    time: item.eventTime || item.time,
  }),
});
