/**
 * infrastructure.controller.js — Campus Infrastructure & Facility Management
 */
const { db } = require('../config/database');
const { createCrudController } = require('../services/crudFactory');
const { TABLES } = require('../utils/constants');

async function resolveDept(data) {
  if (data.departmentId && !data.departmentName) {
    const dept = await db.get('SELECT name FROM departments WHERE id = ?', [data.departmentId]);
    if (dept) data.departmentName = dept.name;
  }
}

module.exports = createCrudController({
  table: TABLES.INFRASTRUCTURE,
  moduleName: 'infrastructure',
  label: 'Infrastructure Facility',
  defaultOrderBy: 'orderNum',
  defaultOrder: 'asc',
  queryFilters: ['category', 'departmentId'],
  searchFields: ['name', 'category', 'departmentName', 'description', 'equipmentInfo'],
  allowedFields: [
    'name', 'category', 'departmentId', 'departmentName', 'description',
    'capacity', 'areaSqft', 'equipmentInfo', 'timings', 'orderNum', 'isActive',
  ],
  intFields: ['departmentId', 'orderNum'],
  booleanFields: ['isActive'],
  nullableFields: ['departmentId'],
  multiImages: { inputName: 'images', urlField: 'imageUrl', publicIdField: 'cloudinaryPublicId', jsonField: 'imagesJson', folder: 'infrastructure' },
  extraFileFields: [
    { inputName: 'docFile', urlField: 'docUrl', folder: 'infrastructure-docs' },
  ],
  beforeCreate: resolveDept,
  beforeUpdate: resolveDept,
});
