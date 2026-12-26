/**
 * programmes.controller.js — Academic Programmes, Academic Years & Semesters Controller
 */
const { db } = require('../config/database');
const { createCrudController } = require('../services/crudFactory');
const { rowToCamel } = require('../services/sql.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { TABLES, PAGINATION } = require('../utils/constants');
const { NotFoundError } = require('../utils/ApiError');

const progCrud = createCrudController({
  table: TABLES.PROGRAMMES,
  moduleName: 'programmes',
  label: 'Programme',
  defaultOrderBy: 'orderNum',
  defaultOrder: 'asc',
  slugSource: 'name',
  queryFilters: ['programmeType', 'departmentId', 'degreeType', 'status'],
  searchFields: ['name', 'code', 'degreeType', 'description', 'eligibility'],
  allowedFields: [
    'name', 'code', 'slug', 'departmentId', 'programmeType', 'degreeType',
    'duration', 'semestersCount', 'eligibility', 'intakeCapacity',
    'description', 'careerOpportunities', 'feeInfo', 'orderNum', 'status', 'isActive',
  ],
  intFields: ['departmentId', 'semestersCount', 'intakeCapacity', 'orderNum'],
  booleanFields: ['isActive'],
  nullableFields: ['departmentId'],
  singleImage: { inputName: 'image', urlField: 'imageUrl', publicIdField: 'cloudinaryPublicId', folder: 'programmes' },
  extraFileFields: [
    { inputName: 'syllabusFile', urlField: 'syllabusUrl', publicIdField: 'syllabusPublicId', folder: 'syllabus' },
  ],
  beforeCreate: (data) => {
    if (data.status === 'inactive') data.isActive = false;
    else if (data.isActive === undefined) data.isActive = true;
    if (!data.status) data.status = data.isActive ? 'active' : 'inactive';
  },
  beforeUpdate: (data) => {
    if (data.status === 'inactive') data.isActive = false;
    else if (data.status === 'active') data.isActive = true;
  },
});

const listWithDepartments = asyncHandler(async (req, res) => {
  const { programmeType, departmentId, search } = req.query;
  const where = ['p.is_active = 1'];
  const params = [];

  if (programmeType && programmeType !== 'all') {
    where.push('p.programme_type = ?');
    params.push(programmeType);
  }
  if (departmentId && departmentId !== 'all') {
    where.push('p.department_id = ?');
    params.push(Number(departmentId));
  }
  if (search) {
    where.push('(p.name LIKE ? OR p.code LIKE ? OR p.degree_type LIKE ? OR d.name LIKE ?)');
    const q = `%${search.trim()}%`;
    params.push(q, q, q, q);
  }

  const rows = await db.all(
    `SELECT p.*, d.name AS department_name, d.slug AS department_slug, d.code AS department_code
     FROM programmes p
     LEFT JOIN departments d ON d.id = p.department_id
     WHERE ${where.join(' AND ')}
     ORDER BY p.order_num ASC, p.id ASC`,
    params
  );

  ApiResponse.success(res, rows.map(rowToCamel), 'Programmes fetched');
});

const getAllWithDepartments = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(parseInt(req.query.limit, 10) || PAGINATION.MAX_LIMIT, PAGINATION.MAX_LIMIT);
  const offset = (page - 1) * limit;

  const rows = await db.all(
    `SELECT p.*, d.name AS department_name
     FROM programmes p
     LEFT JOIN departments d ON d.id = p.department_id
     ORDER BY p.order_num ASC, p.id DESC
     LIMIT ${limit} OFFSET ${offset}`
  );
  const countRow = await db.get('SELECT COUNT(*) AS total FROM programmes');
  const total = Number(countRow?.total || 0);
  const totalPages = Math.ceil(total / limit) || 1;

  ApiResponse.paginated(res, rows.map(rowToCamel), {
    page, limit, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1,
  }, 'All programmes fetched');
});

const getProgrammeDetail = asyncHandler(async (req, res) => {
  const key = String(req.params.codeOrId || '').trim();
  const isNumeric = /^\d+$/.test(key);
  const row = await db.get(
    `SELECT p.*, d.name AS department_name, d.slug AS department_slug, d.code AS department_code, d.email AS department_email
     FROM programmes p
     LEFT JOIN departments d ON d.id = p.department_id
     WHERE ${isNumeric ? 'p.id = ?' : 'p.slug = ? OR LOWER(p.code) = LOWER(?)'}
     LIMIT 1`,
    isNumeric ? [Number(key)] : [key, key]
  );

  if (!row || (!req.user && row.is_active === 0)) {
    throw new NotFoundError('Programme');
  }

  const programme = rowToCamel(row);
  const docs = await db.all(
    'SELECT * FROM academic_documents WHERE programme_id = ? AND is_active = 1 ORDER BY semester ASC, created_at DESC',
    [programme.id]
  );

  ApiResponse.success(res, {
    programme,
    documents: docs.map(rowToCamel),
  }, 'Programme retrieved');
});

const academicYears = createCrudController({
  table: TABLES.ACADEMIC_YEARS,
  moduleName: 'academic_years',
  label: 'Academic Year',
  defaultOrderBy: 'yearLabel',
  defaultOrder: 'desc',
  searchFields: ['yearLabel'],
  allowedFields: ['yearLabel', 'startDate', 'endDate', 'isCurrent', 'status', 'isActive'],
  booleanFields: ['isCurrent', 'isActive'],
});

const semesters = createCrudController({
  table: TABLES.SEMESTERS,
  moduleName: 'semesters',
  label: 'Semester',
  defaultOrderBy: 'semesterNumber',
  defaultOrder: 'asc',
  queryFilters: ['programmeType', 'academicYearId'],
  searchFields: ['name', 'programmeType', 'termLabel'],
  allowedFields: ['name', 'semesterNumber', 'programmeType', 'academicYearId', 'termLabel', 'startDate', 'endDate', 'isActive'],
  intFields: ['semesterNumber', 'academicYearId'],
  booleanFields: ['isActive'],
  nullableFields: ['academicYearId'],
});

module.exports = {
  ...progCrud,
  listWithDepartments,
  getAllWithDepartments,
  getProgrammeDetail,
  academicYears,
  semesters,
};
