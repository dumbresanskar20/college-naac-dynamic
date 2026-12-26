/**
 * achievements.controller.js — Student & Faculty Achievements and Awards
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

const achievements = createCrudController({
  table: TABLES.STUDENT_ACHIEVEMENTS,
  moduleName: 'achievements',
  label: 'Achievement',
  defaultOrderBy: 'createdAt',
  defaultOrder: 'desc',
  queryFilters: ['category', 'recipientType', 'departmentId', 'academicYear'],
  searchFields: ['title', 'studentName', 'departmentName', 'programmeSemester', 'description'],
  allowedFields: [
    'title', 'recipientType', 'studentName', 'departmentId', 'departmentName',
    'programmeSemester', 'category', 'achievementDate', 'academicYear', 'description', 'isActive',
  ],
  fieldAliases: { date: 'achievementDate', recipient: 'studentName', year: 'academicYear' },
  intFields: ['departmentId'],
  booleanFields: ['isActive'],
  nullableFields: ['departmentId'],
  singleImage: { inputName: 'image', urlField: 'imageUrl', publicIdField: 'cloudinaryPublicId', folder: 'achievements' },
  beforeCreate: resolveDept,
  beforeUpdate: resolveDept,
});

const awards = createCrudController({
  table: TABLES.STUDENT_ACHIEVEMENTS,
  moduleName: 'awards',
  label: 'Institutional / Faculty Award',
  fixedFilters: [{ field: 'category', operator: '==', value: 'award' }],
  defaultOrderBy: 'createdAt',
  defaultOrder: 'desc',
  searchFields: ['title', 'studentName', 'departmentName', 'description'],
  allowedFields: [
    'title', 'recipientType', 'studentName', 'departmentId', 'departmentName',
    'achievementDate', 'academicYear', 'description', 'isActive',
  ],
  fieldAliases: { recipient: 'studentName', year: 'academicYear', date: 'achievementDate' },
  intFields: ['departmentId'],
  booleanFields: ['isActive'],
  nullableFields: ['departmentId'],
  singleImage: { inputName: 'image', urlField: 'imageUrl', publicIdField: 'cloudinaryPublicId', folder: 'awards' },
  beforeCreate: resolveDept,
  beforeUpdate: resolveDept,
});

module.exports = {
  listAchievements: achievements.list,
  getAllAchievements: achievements.getAll,
  getAchievementById: achievements.getById,
  createAchievement: achievements.create,
  updateAchievement: achievements.update,
  deleteAchievement: achievements.remove,
  listAwards: awards.list,
  getAllAwards: awards.getAll,
  getAwardById: awards.getById,
  createAward: awards.create,
  updateAward: awards.update,
  deleteAward: awards.remove,
};
