/**
 * scholarships.controller.js — Student Scholarships & Financial Support
 */
const { createCrudController } = require('../services/crudFactory');
const { TABLES } = require('../utils/constants');

module.exports = createCrudController({
  table: TABLES.SCHOLARSHIPS,
  moduleName: 'scholarships',
  label: 'Scholarship',
  defaultOrderBy: 'createdAt',
  defaultOrder: 'desc',
  queryFilters: ['providerType', 'academicYear'],
  searchFields: ['title', 'providerType', 'eligibility', 'benefitAmount', 'academicYear'],
  allowedFields: [
    'title', 'providerType', 'eligibility', 'benefitAmount',
    'academicYear', 'deadline', 'applicationProcess', 'externalLink', 'isActive',
  ],
  booleanFields: ['isActive'],
  singleFile: { inputName: 'file', urlField: 'docUrl', publicIdField: 'docPublicId', folder: 'scholarships' },
});
