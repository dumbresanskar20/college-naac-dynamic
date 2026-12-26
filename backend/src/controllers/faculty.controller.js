/**
 * faculty.controller.js — College Faculty & Non-Teaching Staff Controller
 */
const { db } = require('../config/database');
const { createCrudController } = require('../services/crudFactory');
const { rowToCamel } = require('../services/sql.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { TABLES } = require('../utils/constants');

const facultyCrud = createCrudController({
  table: TABLES.FACULTY,
  moduleName: 'faculty',
  label: 'Faculty / Staff Member',
  defaultOrderBy: 'orderNum',
  defaultOrder: 'asc',
  queryFilters: ['departmentId', 'department', 'staffCategory', 'status'],
  searchFields: ['name', 'designation', 'department', 'qualification', 'specialization', 'researchInterests'],
  allowedFields: [
    'name', 'designation', 'staffCategory', 'departmentId', 'department',
    'qualification', 'specialization', 'teachingExperience', 'industryExperience',
    'researchExperience', 'experience', 'biography', 'researchInterests',
    'email', 'phone', 'orderNum', 'status', 'isActive',
  ],
  fieldAliases: { order: 'orderNum' },
  intFields: ['departmentId', 'orderNum'],
  booleanFields: ['isActive'],
  nullableFields: ['departmentId'],
  singleImage: { inputName: 'photo', urlField: 'imageUrl', publicIdField: 'cloudinaryPublicId', folder: 'faculty' },
  extraFileFields: [
    { inputName: 'profileDoc', urlField: 'profileDocUrl', publicIdField: 'profileDocPublicId', folder: 'faculty-profiles' },
  ],
  afterFormat: (item) => ({
    ...item,
    photoUrl: item.imageUrl || '',
  }),
  beforeCreate: async (data) => {
    if (data.departmentId && !data.department) {
      const dept = await db.get('SELECT name FROM departments WHERE id = ?', [data.departmentId]);
      if (dept) data.department = dept.name;
    }
    if (data.status === 'inactive') data.isActive = false;
    else if (data.isActive === undefined) data.isActive = true;
    if (!data.status) data.status = data.isActive ? 'active' : 'inactive';
  },
  beforeUpdate: async (data) => {
    if (data.departmentId && !data.department) {
      const dept = await db.get('SELECT name FROM departments WHERE id = ?', [data.departmentId]);
      if (dept) data.department = dept.name;
    }
    if (data.status === 'inactive') data.isActive = false;
    else if (data.status === 'active') data.isActive = true;
  },
});

const listStaffOnly = asyncHandler(async (req, res) => {
  const rows = await db.all(
    "SELECT * FROM faculty WHERE is_active = 1 AND staff_category = 'non_teaching' ORDER BY order_num ASC, id ASC"
  );
  ApiResponse.success(res, rows.map((r) => {
    const c = rowToCamel(r);
    return { ...c, photoUrl: c.imageUrl || '' };
  }), 'Administrative and support staff fetched');
});

module.exports = {
  listFaculty: facultyCrud.list,
  getAllFaculty: facultyCrud.getAll,
  getFacultyById: facultyCrud.getById,
  createFaculty: facultyCrud.create,
  updateFaculty: facultyCrud.update,
  deleteFaculty: facultyCrud.remove,
  listStaff: listStaffOnly,
  getAllStaff: facultyCrud.getAll,
  getStaffById: facultyCrud.getById,
  createStaff: facultyCrud.create,
  updateStaff: facultyCrud.update,
  deleteStaff: facultyCrud.remove,
};
