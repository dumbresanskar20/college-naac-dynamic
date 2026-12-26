/**
 * universityToppers.controller.js — University Merit Rankers & Toppers
 */
const { db } = require('../config/database');
const { createCrudController } = require('../services/crudFactory');
const { rowToCamel } = require('../services/sql.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { TABLES } = require('../utils/constants');

const toppersCrud = createCrudController({
  table: TABLES.UNIVERSITY_TOPPERS,
  moduleName: 'university_toppers',
  label: 'University Topper',
  defaultOrderBy: 'rankNum',
  defaultOrder: 'asc',
  queryFilters: ['academicYear', 'programmeName', 'departmentName'],
  searchFields: ['studentName', 'programmeName', 'departmentName', 'academicYear', 'remarks'],
  allowedFields: [
    'studentName', 'programmeName', 'departmentName', 'semesterOrYear',
    'percentage', 'cgpa', 'totalMarks', 'rankNum', 'academicYear', 'remarks', 'isActive',
  ],
  intFields: ['rankNum'],
  booleanFields: ['isActive'],
  singleImage: { inputName: 'image', urlField: 'imageUrl', publicIdField: 'cloudinaryPublicId', folder: 'toppers' },
});

const getYears = asyncHandler(async (req, res) => {
  const rows = await db.all(
    'SELECT DISTINCT academic_year FROM university_toppers WHERE is_active = 1 ORDER BY academic_year DESC'
  );
  ApiResponse.success(res, rows.map((r) => r.academic_year), 'Topper years fetched');
});

const getLatestTop3 = asyncHandler(async (req, res) => {
  const latest = await db.get(
    'SELECT academic_year FROM university_toppers WHERE is_active = 1 ORDER BY academic_year DESC LIMIT 1'
  );
  if (!latest) {
    return ApiResponse.success(res, { year: null, toppers: [] }, 'No toppers found');
  }
  const rows = await db.all(
    'SELECT * FROM university_toppers WHERE is_active = 1 AND academic_year = ? ORDER BY rank_num ASC, id ASC LIMIT 3',
    [latest.academic_year]
  );
  ApiResponse.success(res, { year: latest.academic_year, toppers: rows.map(rowToCamel) }, 'Latest university toppers fetched');
});

module.exports = {
  ...toppersCrud,
  getYears,
  getLatestTop3,
};
