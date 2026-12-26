/**
 * policies.controller.js — Institutional Policies & Regulations
 */
const { createCrudController } = require('../services/crudFactory');
const { TABLES } = require('../utils/constants');

module.exports = createCrudController({
  table: TABLES.INSTITUTIONAL_POLICIES,
  moduleName: 'institutional_policies',
  label: 'Institutional Policy',
  defaultOrderBy: 'publicationDate',
  defaultOrder: 'desc',
  publicStatusField: 'status',
  publicStatusValue: 'published',
  queryFilters: ['category', 'academicYear', 'status'],
  searchFields: ['title', 'category', 'academicYear', 'description'],
  allowedFields: [
    'title', 'category', 'description', 'academicYear',
    'publicationDate', 'externalLink', 'status', 'isActive',
  ],
  booleanFields: ['isActive'],
  singleFile: { inputName: 'file', urlField: 'fileUrl', publicIdField: 'cloudinaryPublicId', folder: 'policies' },
});
