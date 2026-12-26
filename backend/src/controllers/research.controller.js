/**
 * research.controller.js — Research Publications, Projects, Grants, Patents & Research Activities
 */
const { db } = require('../config/database');
const { createCrudController } = require('../services/crudFactory');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { TABLES } = require('../utils/constants');

async function resolveDepartmentName(data) {
  if (data.departmentId && !data.departmentName) {
    const dept = await db.get('SELECT name FROM departments WHERE id = ?', [data.departmentId]);
    if (dept) data.departmentName = dept.name;
  }
}

const publications = createCrudController({
  table: TABLES.RESEARCH_PUBLICATIONS,
  moduleName: 'research_publications',
  label: 'Research Publication',
  defaultOrderBy: 'publicationYear',
  defaultOrder: 'desc',
  publishedField: 'isPublished',
  queryFilters: ['departmentId', 'publicationType', 'publicationYear'],
  searchFields: ['title', 'authors', 'departmentName', 'journalOrConference', 'publicationYear'],
  allowedFields: [
    'title', 'authors', 'departmentId', 'departmentName', 'publicationType',
    'journalOrConference', 'publicationYear', 'doi', 'publicationLink', 'isPublished', 'isActive',
  ],
  intFields: ['departmentId'],
  booleanFields: ['isPublished', 'isActive'],
  nullableFields: ['departmentId'],
  singleFile: { inputName: 'file', urlField: 'fileUrl', publicIdField: 'cloudinaryPublicId', folder: 'research-publications' },
  beforeCreate: resolveDepartmentName,
  beforeUpdate: resolveDepartmentName,
});

const projects = createCrudController({
  table: TABLES.RESEARCH_PROJECTS,
  moduleName: 'research_projects',
  label: 'Research Project',
  defaultOrderBy: 'startDate',
  defaultOrder: 'desc',
  publishedField: 'isPublished',
  queryFilters: ['departmentId', 'projectStatus'],
  searchFields: ['title', 'principalInvestigator', 'fundingAgency', 'departmentName', 'summary'],
  allowedFields: [
    'title', 'principalInvestigator', 'coInvestigators', 'departmentId', 'departmentName',
    'fundingAgency', 'fundingAmount', 'startDate', 'endDate', 'projectStatus',
    'summary', 'isPublished', 'isActive',
  ],
  intFields: ['departmentId'],
  booleanFields: ['isPublished', 'isActive'],
  nullableFields: ['departmentId'],
  singleFile: { inputName: 'file', urlField: 'fileUrl', publicIdField: 'cloudinaryPublicId', folder: 'research-projects' },
  beforeCreate: resolveDepartmentName,
  beforeUpdate: resolveDepartmentName,
});

const grants = createCrudController({
  table: TABLES.RESEARCH_GRANTS,
  moduleName: 'research_grants',
  label: 'Research Grant',
  defaultOrderBy: 'sanctionYear',
  defaultOrder: 'desc',
  publishedField: 'isPublished',
  queryFilters: ['departmentId', 'grantType', 'sanctionYear', 'status'],
  searchFields: ['title', 'recipientName', 'grantingAgency', 'departmentName'],
  allowedFields: [
    'title', 'recipientName', 'departmentId', 'departmentName', 'grantingAgency',
    'grantType', 'amount', 'sanctionYear', 'duration', 'status', 'isPublished', 'isActive',
  ],
  intFields: ['departmentId'],
  booleanFields: ['isPublished', 'isActive'],
  nullableFields: ['departmentId'],
  singleFile: { inputName: 'file', urlField: 'fileUrl', publicIdField: 'cloudinaryPublicId', folder: 'research-grants' },
  beforeCreate: resolveDepartmentName,
  beforeUpdate: resolveDepartmentName,
});

const patents = createCrudController({
  table: TABLES.PATENTS,
  moduleName: 'patents',
  label: 'Patent',
  defaultOrderBy: 'filingDate',
  defaultOrder: 'desc',
  publishedField: 'isPublished',
  queryFilters: ['departmentId', 'patentStatus'],
  searchFields: ['title', 'inventors', 'applicationNumber', 'departmentName', 'summary'],
  allowedFields: [
    'title', 'inventors', 'departmentId', 'departmentName', 'applicationNumber',
    'filingDate', 'grantDate', 'patentStatus', 'summary', 'isPublished', 'isActive',
  ],
  intFields: ['departmentId'],
  booleanFields: ['isPublished', 'isActive'],
  nullableFields: ['departmentId'],
  singleFile: { inputName: 'file', urlField: 'fileUrl', publicIdField: 'cloudinaryPublicId', folder: 'patents' },
  beforeCreate: resolveDepartmentName,
  beforeUpdate: resolveDepartmentName,
});

const activities = createCrudController({
  table: TABLES.RESEARCH_ACTIVITIES,
  moduleName: 'research_activities',
  label: 'Research Activity',
  defaultOrderBy: 'activityDate',
  defaultOrder: 'desc',
  publishedField: 'isPublished',
  queryFilters: ['departmentId', 'activityType'],
  searchFields: ['title', 'activityType', 'departmentName', 'resourcePerson', 'description'],
  allowedFields: [
    'title', 'activityType', 'departmentId', 'departmentName', 'activityDate',
    'resourcePerson', 'participantsCount', 'description', 'outcomes', 'isPublished', 'isActive',
  ],
  intFields: ['departmentId', 'participantsCount'],
  booleanFields: ['isPublished', 'isActive'],
  nullableFields: ['departmentId'],
  singleImage: { inputName: 'image', urlField: 'imageUrl', folder: 'research-activities' },
  extraFileFields: [
    { inputName: 'docFile', urlField: 'docUrl', publicIdField: 'docPublicId', folder: 'research-activities' },
  ],
  beforeCreate: resolveDepartmentName,
  beforeUpdate: resolveDepartmentName,
});

const getOverview = asyncHandler(async (req, res) => {
  const [pub, proj, grant, pat, act, mou] = await Promise.all([
    db.get('SELECT COUNT(*) AS count FROM research_publications WHERE is_active = 1 AND is_published = 1'),
    db.get('SELECT COUNT(*) AS count FROM research_projects WHERE is_active = 1 AND is_published = 1'),
    db.get('SELECT COUNT(*) AS count FROM research_grants WHERE is_active = 1 AND is_published = 1'),
    db.get('SELECT COUNT(*) AS count FROM patents WHERE is_active = 1 AND is_published = 1'),
    db.get('SELECT COUNT(*) AS count FROM research_activities WHERE is_active = 1 AND is_published = 1'),
    db.get('SELECT COUNT(*) AS count FROM mou_collaborations WHERE is_active = 1 AND is_published = 1'),
  ]);

  ApiResponse.success(res, {
    publications: Number(pub?.count || 0),
    projects: Number(proj?.count || 0),
    grants: Number(grant?.count || 0),
    patents: Number(pat?.count || 0),
    activities: Number(act?.count || 0),
    collaborations: Number(mou?.count || 0),
  }, 'Research overview stats fetched');
});

module.exports = {
  publications,
  projects,
  grants,
  patents,
  activities,
  getOverview,
};
