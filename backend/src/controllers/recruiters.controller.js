/**
 * recruiters.controller.js — Placement Recruiters & Company Partners
 */
const { createCrudController } = require('../services/crudFactory');
const { TABLES } = require('../utils/constants');

module.exports = createCrudController({
  table: TABLES.RECRUITERS,
  moduleName: 'recruiters',
  label: 'Recruiter',
  defaultOrderBy: 'orderNum',
  defaultOrder: 'asc',
  queryFilters: ['industrySector'],
  searchFields: ['companyName', 'industrySector', 'hiringRoles', 'description'],
  allowedFields: [
    'companyName', 'industrySector', 'website', 'description',
    'hiringRoles', 'orderNum', 'isActive',
  ],
  intFields: ['orderNum'],
  booleanFields: ['isActive'],
  singleImage: { inputName: 'logo', urlField: 'logoUrl', publicIdField: 'cloudinaryPublicId', folder: 'recruiters' },
});
