/**
 * studentLife.controller.js — Campus Life, NSS, NCC, Sports, Cultural, Extension & Industrial Visits
 */
const { db } = require('../config/database');
const { createCrudController } = require('../services/crudFactory');
const { TABLES } = require('../utils/constants');

async function resolveDept(data) {
  if (data.departmentId && !data.departmentName) {
    const d = await db.get('SELECT name FROM departments WHERE id = ?', [data.departmentId]);
    if (d) data.departmentName = d.name;
  }
}

module.exports = createCrudController({
  table: TABLES.STUDENT_LIFE,
  moduleName: 'student_life',
  label: 'Campus & Student Activity',
  defaultOrderBy: 'createdAt',
  defaultOrder: 'desc',
  queryFilters: ['category', 'departmentId'],
  searchFields: ['title', 'category', 'departmentName', 'venue', 'description', 'outcomes'],
  allowedFields: [
    'title', 'category', 'departmentId', 'departmentName', 'activityDate',
    'venue', 'participantsCount', 'description', 'outcomes', 'isActive',
  ],
  intFields: ['departmentId', 'participantsCount'],
  booleanFields: ['isActive'],
  nullableFields: ['departmentId'],
  multiImages: { inputName: 'images', urlField: 'imageUrl', jsonField: 'imagesJson', folder: 'student-life' },
  extraFileFields: [
    { inputName: 'docFile', urlField: 'docUrl', folder: 'student-life-docs' },
  ],
  beforeCreate: resolveDept,
  beforeUpdate: resolveDept,
});
