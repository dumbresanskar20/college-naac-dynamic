/**
 * collaborations.controller.js — MoUs and Institutional Collaborations
 */
const { db } = require('../config/database');
const { createCrudController } = require('../services/crudFactory');
const { TABLES } = require('../utils/constants');

async function resolveDepartment(data) {
  if (data.departmentId && !data.departmentName) {
    const dept = await db.get('SELECT name FROM departments WHERE id = ?', [data.departmentId]);
    if (dept) data.departmentName = dept.name;
  }
}

module.exports = createCrudController({
  table: TABLES.MOU_COLLABORATIONS,
  moduleName: 'mou_collaborations',
  label: 'MoU / Collaboration',
  defaultOrderBy: 'signingDate',
  defaultOrder: 'desc',
  publishedField: 'isPublished',
  queryFilters: ['collaborationType', 'departmentId', 'status'],
  searchFields: ['organizationName', 'title', 'collaborationType', 'departmentName', 'objectives', 'outcomes'],
  allowedFields: [
    'organizationName', 'title', 'collaborationType', 'departmentId', 'departmentName',
    'signingDate', 'validity', 'objectives', 'activities', 'outcomes',
    'status', 'isPublished', 'isActive',
  ],
  intFields: ['departmentId'],
  booleanFields: ['isPublished', 'isActive'],
  nullableFields: ['departmentId'],
  singleFile: { inputName: 'file', urlField: 'mouDocUrl', publicIdField: 'mouDocPublicId', folder: 'mous' },
  multiImages: { inputName: 'images', urlField: 'imageUrl', jsonField: 'imagesJson', folder: 'collaborations' },
  beforeCreate: resolveDepartment,
  beforeUpdate: resolveDepartment,
});
