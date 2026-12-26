/**
 * committees.controller.js — Committees & Cells, Members & Reports
 * Confidential investigation records (visibility = 'private') are hidden from public endpoints.
 */
const { db } = require('../config/database');
const { createCrudController } = require('../services/crudFactory');
const { rowToCamel } = require('../services/sql.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { TABLES } = require('../utils/constants');
const { NotFoundError } = require('../utils/ApiError');

const committeesCrud = createCrudController({
  table: TABLES.COMMITTEES,
  moduleName: 'committees',
  label: 'Committee / Cell',
  defaultOrderBy: 'orderNum',
  defaultOrder: 'asc',
  slugSource: 'name',
  queryFilters: ['category'],
  searchFields: ['name', 'category', 'chairpersonName', 'coordinatorName', 'description'],
  allowedFields: [
    'name', 'slug', 'category', 'description', 'objectives', 'functions',
    'chairpersonName', 'chairpersonDesignation', 'coordinatorName', 'coordinatorEmail',
    'officialEmail', 'officeLocation', 'orderNum', 'isActive',
  ],
  intFields: ['orderNum'],
  booleanFields: ['isActive'],
  singleFile: {
    inputName: 'file',
    urlField: 'appointmentOrderUrl',
    publicIdField: 'appointmentOrderPublicId',
    folder: 'committees',
  },
});

const members = createCrudController({
  table: TABLES.COMMITTEE_MEMBERS,
  moduleName: 'committee_members',
  label: 'Committee Member',
  defaultOrderBy: 'orderNum',
  defaultOrder: 'asc',
  queryFilters: ['committeeId', 'committeeRole'],
  searchFields: ['memberName', 'designation', 'department', 'committeeRole'],
  allowedFields: [
    'committeeId', 'memberName', 'designation', 'department',
    'committeeRole', 'contactInfo', 'orderNum', 'isActive',
  ],
  intFields: ['committeeId', 'orderNum'],
  booleanFields: ['isActive'],
});

const reports = createCrudController({
  table: TABLES.COMMITTEE_REPORTS,
  moduleName: 'committee_reports',
  label: 'Committee Report / Minutes',
  defaultOrderBy: 'eventDate',
  defaultOrder: 'desc',
  visibilityField: 'visibility',
  queryFilters: ['committeeId', 'reportType', 'academicYear'],
  searchFields: ['title', 'reportType', 'academicYear', 'summary'],
  allowedFields: [
    'committeeId', 'reportType', 'title', 'academicYear', 'eventDate',
    'summary', 'visibility', 'isActive',
  ],
  intFields: ['committeeId'],
  booleanFields: ['isActive'],
  singleFile: { inputName: 'file', urlField: 'fileUrl', publicIdField: 'cloudinaryPublicId', folder: 'committee-reports' },
});

/**
 * GET /api/committees/:slugOrId — Reusable committee detail endpoint
 */
const getCommitteeDetail = asyncHandler(async (req, res) => {
  const key = String(req.params.slugOrId || '').trim();
  const isNumeric = /^\d+$/.test(key);
  const row = await db.get(
    isNumeric ? 'SELECT * FROM committees WHERE id = ? LIMIT 1' : 'SELECT * FROM committees WHERE slug = ? LIMIT 1',
    [isNumeric ? Number(key) : key]
  );

  if (!row || (!req.user && row.is_active === 0)) {
    throw new NotFoundError('Committee');
  }

  const committee = rowToCamel(row);
  const [membersRows, reportRows] = await Promise.all([
    db.all(
      'SELECT * FROM committee_members WHERE committee_id = ? AND is_active = 1 ORDER BY order_num ASC, id ASC',
      [committee.id]
    ),
    db.all(
      `SELECT * FROM committee_reports
       WHERE committee_id = ? AND is_active = 1 AND visibility = 'public'
       ORDER BY event_date DESC, id DESC`,
      [committee.id]
    ),
  ]);

  ApiResponse.success(res, {
    committee,
    members: membersRows.map(rowToCamel),
    reports: reportRows.map(rowToCamel),
  }, 'Committee detail retrieved');
});

module.exports = {
  ...committeesCrud,
  members,
  reports,
  getCommitteeDetail,
};
