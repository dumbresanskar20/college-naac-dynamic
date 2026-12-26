/**
 * alumniContent.controller.js — Alumni Committee, Activities, Achievements, Contributions, Testimonials, Reports & Events
 */
const { createCrudController } = require('../services/crudFactory');
const { TABLES } = require('../utils/constants');

const stories = createCrudController({
  table: TABLES.ALUMNI_CONTENT,
  moduleName: 'alumni_content',
  label: 'Alumni Content Entry',
  defaultOrderBy: 'createdAt',
  defaultOrder: 'desc',
  publishedField: 'isPublished',
  queryFilters: ['entryType', 'batchYear'],
  searchFields: ['title', 'alumniName', 'programmeDept', 'designationOrg', 'description'],
  allowedFields: [
    'entryType', 'title', 'alumniName', 'batchYear', 'programmeDept',
    'designationOrg', 'description', 'isPublished', 'isActive',
  ],
  fieldAliases: { author: 'alumniName', batch: 'batchYear', content: 'description' },
  booleanFields: ['isPublished', 'isActive'],
  singleImage: { inputName: 'image', urlField: 'imageUrl', folder: 'alumni' },
  extraFileFields: [{ inputName: 'file', urlField: 'fileUrl', folder: 'alumni-reports' }],
});

const events = createCrudController({
  table: TABLES.UPCOMING_EVENTS,
  moduleName: 'alumni_events',
  label: 'Alumni Event',
  fixedFilters: [{ field: 'type', operator: '==', value: 'alumni' }],
  defaultOrderBy: 'eventDate',
  defaultOrder: 'asc',
  searchFields: ['title', 'venue', 'description'],
  allowedFields: ['title', 'description', 'eventDate', 'eventTime', 'venue', 'isActive'],
  fieldAliases: { date: 'eventDate', time: 'eventTime' },
  booleanFields: ['isActive'],
  afterFormat: (item) => ({ ...item, date: item.eventDate || item.date }),
});

module.exports = {
  listStories: stories.list,
  getAllStories: stories.getAll,
  getStoryById: stories.getById,
  createStory: stories.create,
  updateStory: stories.update,
  deleteStory: stories.remove,
  listAlumniEvents: events.list,
  getAllAlumniEvents: events.getAll,
  getAlumniEventById: events.getById,
  createAlumniEvent: events.create,
  updateAlumniEvent: events.update,
  deleteAlumniEvent: events.remove,
};
