/**
 * disclosures.controller.js — Mandatory Disclosures, Affiliations, Approvals & NIRF
 */
const { createCrudController } = require('../services/crudFactory');
const { TABLES } = require('../utils/constants');

module.exports = createCrudController({
  table: TABLES.INSTITUTIONAL_DISCLOSURES,
  moduleName: 'institutional_disclosures',
  label: 'Mandatory Disclosure',
  defaultOrderBy: 'publicationDate',
  defaultOrder: 'desc',
  publicStatusField: 'status',
  publicStatusValue: 'published',
  queryFilters: ['category', 'academicYear', 'status'],
  searchFields: ['title', 'category', 'academicYear', 'referenceCode', 'description'],
  allowedFields: [
    'title', 'category', 'description', 'academicYear',
    'publicationDate', 'referenceCode', 'externalLink', 'status', 'isActive',
  ],
  booleanFields: ['isActive'],
  singleFile: { inputName: 'file', urlField: 'fileUrl', publicIdField: 'cloudinaryPublicId', folder: 'disclosures' },
});
