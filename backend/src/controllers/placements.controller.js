/**
 * placements.controller.js — Placement Statistics (Aggregate Public), Training Activities & Internships
 *
 * Security rule: Confidential student placement notes (`confidentialNotes`) are NEVER returned in public APIs.
 */
const { db } = require('../config/database');
const { createCrudController } = require('../services/crudFactory');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { TABLES } = require('../utils/constants');

async function resolveDept(data) {
  if (data.departmentId && !data.departmentName) {
    const dept = await db.get('SELECT name FROM departments WHERE id = ?', [data.departmentId]);
    if (dept) data.departmentName = dept.name;
  }
}

const records = createCrudController({
  table: TABLES.PLACEMENTS,
  moduleName: 'placements',
  label: 'Placement Record',
  defaultOrderBy: 'academicYear',
  defaultOrder: 'desc',
  publishedField: 'isPublished',
  stripPublicFields: ['confidentialNotes'],
  queryFilters: ['academicYear', 'departmentId', 'programmeName'],
  searchFields: ['academicYear', 'departmentName', 'programmeName', 'recruiterNames'],
  allowedFields: [
    'academicYear', 'departmentId', 'departmentName', 'programmeName',
    'studentsEligible', 'studentsPlaced', 'highestPackage', 'averagePackage',
    'medianPackage', 'recruiterNames', 'confidentialNotes', 'isPublished', 'isActive',
  ],
  intFields: ['departmentId', 'studentsEligible', 'studentsPlaced'],
  booleanFields: ['isPublished', 'isActive'],
  nullableFields: ['departmentId'],
  singleFile: { inputName: 'file', urlField: 'reportUrl', publicIdField: 'reportPublicId', folder: 'placements' },
  beforeCreate: resolveDept,
  beforeUpdate: resolveDept,
});

const training = createCrudController({
  table: TABLES.TRAINING_ACTIVITIES,
  moduleName: 'training_activities',
  label: 'Training Activity',
  defaultOrderBy: 'activityDate',
  defaultOrder: 'desc',
  queryFilters: ['category', 'academicYear'],
  searchFields: ['title', 'category', 'academicYear', 'departmentName', 'trainerName', 'description'],
  allowedFields: [
    'title', 'category', 'academicYear', 'departmentName', 'activityDate',
    'trainerName', 'participantsCount', 'description', 'outcomes', 'isActive',
  ],
  intFields: ['participantsCount'],
  booleanFields: ['isActive'],
  singleImage: { inputName: 'image', urlField: 'imageUrl', folder: 'training' },
  extraFileFields: [{ inputName: 'docFile', urlField: 'docUrl', folder: 'training' }],
});

const internships = createCrudController({
  table: TABLES.INTERNSHIPS,
  moduleName: 'internships',
  label: 'Internship Opportunity',
  defaultOrderBy: 'createdAt',
  defaultOrder: 'desc',
  queryFilters: ['departmentId', 'academicYear', 'status'],
  searchFields: ['title', 'organizationName', 'departmentName', 'programmeName', 'description'],
  allowedFields: [
    'title', 'organizationName', 'departmentId', 'departmentName', 'programmeName',
    'academicYear', 'duration', 'stipendInfo', 'studentsCount', 'description',
    'applyLink', 'status', 'isActive',
  ],
  intFields: ['departmentId', 'studentsCount'],
  booleanFields: ['isActive'],
  nullableFields: ['departmentId'],
  singleFile: { inputName: 'file', urlField: 'docUrl', folder: 'internships' },
  beforeCreate: resolveDept,
  beforeUpdate: resolveDept,
});

const getOverview = asyncHandler(async (req, res) => {
  const [agg, recruitersRow, trainingRow, internRow] = await Promise.all([
    db.get(
      `SELECT COALESCE(SUM(students_placed), 0) AS totalPlaced,
              COALESCE(SUM(students_eligible), 0) AS totalEligible
       FROM placements WHERE is_active = 1 AND is_published = 1`
    ),
    db.get('SELECT COUNT(*) AS count FROM recruiters WHERE is_active = 1'),
    db.get('SELECT COUNT(*) AS count FROM training_activities WHERE is_active = 1'),
    db.get('SELECT COUNT(*) AS count FROM internships WHERE is_active = 1'),
  ]);

  ApiResponse.success(res, {
    totalPlaced: Number(agg?.totalPlaced || 0),
    totalEligible: Number(agg?.totalEligible || 0),
    recruitersCount: Number(recruitersRow?.count || 0),
    trainingCount: Number(trainingRow?.count || 0),
    internshipsCount: Number(internRow?.count || 0),
  }, 'Placement overview fetched');
});

module.exports = {
  records,
  training,
  internships,
  getOverview,
};
