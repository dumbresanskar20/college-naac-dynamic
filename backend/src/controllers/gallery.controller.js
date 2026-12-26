/**
 * gallery.controller.js — College Photo Gallery & Albums Controller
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
  table: TABLES.GALLERY,
  moduleName: 'gallery',
  label: 'Gallery Album',
  defaultOrderBy: 'createdAt',
  defaultOrder: 'desc',
  queryFilters: ['category', 'departmentId', 'departmentName'],
  searchFields: ['title', 'category', 'departmentName', 'description'],
  allowedFields: ['title', 'category', 'departmentId', 'departmentName', 'description', 'isActive'],
  intFields: ['departmentId'],
  booleanFields: ['isActive'],
  nullableFields: ['departmentId'],
  multiImages: { inputName: 'images', urlField: 'imageUrl', publicIdField: 'cloudinaryPublicId', jsonField: 'imagesJson', folder: 'gallery' },
  beforeCreate: resolveDept,
  beforeUpdate: resolveDept,
});
