/**
 * news.controller.js — Announcements, Ticker, Circulars & Holidays Controller
 */
const { createCrudController } = require('../services/crudFactory');
const { TABLES } = require('../utils/constants');

const announcements = createCrudController({
  table: TABLES.ANNOUNCEMENTS,
  moduleName: 'announcements',
  label: 'Announcement',
  defaultOrderBy: 'createdAt',
  defaultOrder: 'desc',
  queryFilters: ['category', 'priority'],
  searchFields: ['title', 'content', 'category'],
  allowedFields: ['title', 'content', 'category', 'priority', 'expiresAt', 'isActive'],
  booleanFields: ['isActive'],
  singleFile: { inputName: 'file', urlField: 'fileUrl', publicIdField: 'cloudinaryPublicId', folder: 'announcements' },
});

const ticker = createCrudController({
  table: TABLES.TICKER_ITEMS,
  moduleName: 'ticker_items',
  label: 'Ticker Item',
  defaultOrderBy: 'orderNum',
  defaultOrder: 'asc',
  searchFields: ['text', 'link'],
  allowedFields: ['text', 'link', 'orderNum', 'isActive'],
  fieldAliases: { order: 'orderNum' },
  intFields: ['orderNum'],
  booleanFields: ['isActive'],
});

const circulars = createCrudController({
  table: TABLES.CIRCULARS_HOLIDAYS,
  moduleName: 'circulars',
  label: 'Circular',
  fixedFilters: [{ field: 'type', operator: '==', value: 'circular' }],
  defaultOrderBy: 'createdAt',
  defaultOrder: 'desc',
  searchFields: ['title', 'description'],
  allowedFields: ['title', 'description', 'eventDate', 'fileUrl', 'isActive'],
  fieldAliases: { date: 'eventDate' },
  booleanFields: ['isActive'],
  singleFile: { inputName: 'file', urlField: 'fileUrl', publicIdField: 'cloudinaryPublicId', folder: 'circulars' },
});

const holidays = createCrudController({
  table: TABLES.CIRCULARS_HOLIDAYS,
  moduleName: 'holidays',
  label: 'Holiday',
  fixedFilters: [{ field: 'type', operator: '==', value: 'holiday' }],
  defaultOrderBy: 'eventDate',
  defaultOrder: 'asc',
  searchFields: ['title', 'description'],
  allowedFields: ['title', 'description', 'eventDate', 'isActive'],
  fieldAliases: { date: 'eventDate' },
  booleanFields: ['isActive'],
});

module.exports = {
  listAnnouncements: announcements.list,
  getAllAnnouncements: announcements.getAll,
  getAnnouncementById: announcements.getById,
  createAnnouncement: announcements.create,
  updateAnnouncement: announcements.update,
  deleteAnnouncement: announcements.remove,

  listTicker: ticker.list,
  getAllTicker: ticker.getAll,
  getTickerById: ticker.getById,
  createTicker: ticker.create,
  updateTicker: ticker.update,
  deleteTicker: ticker.remove,

  listCirculars: circulars.list,
  getAllCirculars: circulars.getAll,
  getCircularById: circulars.getById,
  createCircular: circulars.create,
  updateCircular: circulars.update,
  deleteCircular: circulars.remove,

  listHolidays: holidays.list,
  getAllHolidays: holidays.getAll,
  getHolidayById: holidays.getById,
  createHoliday: holidays.create,
  updateHoliday: holidays.update,
  deleteHoliday: holidays.remove,
};
