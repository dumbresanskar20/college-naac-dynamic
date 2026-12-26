/**
 * iqac.controller.js — IQAC Members, Meetings, Minutes, Action Taken Reports, Activities, Best Practices, Institutional Distinctiveness & Academic Audits
 */
const { createCrudController } = require('../services/crudFactory');
const { TABLES } = require('../utils/constants');

const members = createCrudController({
  table: TABLES.IQAC_MEMBERS,
  moduleName: 'iqac_members',
  label: 'IQAC Member',
  defaultOrderBy: 'orderNum',
  defaultOrder: 'asc',
  queryFilters: ['iqacRole', 'department', 'status'],
  searchFields: ['name', 'designation', 'department', 'iqacRole'],
  allowedFields: [
    'name', 'designation', 'department', 'iqacRole', 'appointmentDate',
    'tenure', 'email', 'orderNum', 'status', 'isActive',
  ],
  intFields: ['orderNum'],
  booleanFields: ['isActive'],
  singleImage: { inputName: 'photo', urlField: 'photoUrl', publicIdField: 'cloudinaryPublicId', folder: 'iqac' },
});

const meetings = createCrudController({
  table: TABLES.IQAC_MEETINGS,
  moduleName: 'iqac_meetings',
  label: 'IQAC Meeting',
  defaultOrderBy: 'meetingDate',
  defaultOrder: 'desc',
  publishedField: 'isPublished',
  queryFilters: ['academicYear'],
  searchFields: ['title', 'academicYear', 'venue', 'agenda', 'participants'],
  allowedFields: [
    'title', 'meetingDate', 'academicYear', 'venue', 'agenda',
    'participants', 'supportingDocUrl', 'isPublished', 'isActive',
  ],
  booleanFields: ['isPublished', 'isActive'],
  singleFile: { inputName: 'file', urlField: 'noticeUrl', publicIdField: 'noticePublicId', folder: 'iqac-meetings' },
});

const minutes = createCrudController({
  table: TABLES.IQAC_MINUTES,
  moduleName: 'iqac_minutes',
  label: 'IQAC Meeting Minutes',
  defaultOrderBy: 'meetingDate',
  defaultOrder: 'desc',
  publishedField: 'isPublished',
  queryFilters: ['academicYear', 'meetingId'],
  searchFields: ['title', 'academicYear', 'minutesSummary', 'decisions'],
  allowedFields: [
    'meetingId', 'title', 'meetingDate', 'academicYear',
    'minutesSummary', 'decisions', 'isPublished', 'isActive',
  ],
  intFields: ['meetingId'],
  booleanFields: ['isPublished', 'isActive'],
  nullableFields: ['meetingId'],
  singleFile: { inputName: 'file', urlField: 'fileUrl', publicIdField: 'cloudinaryPublicId', folder: 'iqac-minutes' },
});

const actionReports = createCrudController({
  table: TABLES.IQAC_ACTION_REPORTS,
  moduleName: 'iqac_action_reports',
  label: 'Action Taken Report',
  defaultOrderBy: 'createdAt',
  defaultOrder: 'desc',
  publishedField: 'isPublished',
  queryFilters: ['academicYear', 'meetingId', 'progressStatus'],
  searchFields: ['actionItem', 'responsibleDepartment', 'academicYear', 'remarks'],
  allowedFields: [
    'meetingId', 'academicYear', 'actionItem', 'responsibleDepartment',
    'targetDate', 'completionDate', 'progressStatus', 'remarks',
    'isPublished', 'isActive',
  ],
  intFields: ['meetingId'],
  booleanFields: ['isPublished', 'isActive'],
  nullableFields: ['meetingId'],
  singleFile: { inputName: 'file', urlField: 'fileUrl', publicIdField: 'cloudinaryPublicId', folder: 'iqac-atr' },
});

const activities = createCrudController({
  table: TABLES.IQAC_ACTIVITIES,
  moduleName: 'iqac_activities',
  label: 'IQAC Activity',
  defaultOrderBy: 'activityDate',
  defaultOrder: 'desc',
  publishedField: 'isPublished',
  queryFilters: ['category', 'academicYear'],
  searchFields: ['title', 'category', 'academicYear', 'description', 'outcomes'],
  allowedFields: [
    'title', 'activityDate', 'category', 'academicYear',
    'description', 'outcomes', 'isPublished', 'isActive',
  ],
  booleanFields: ['isPublished', 'isActive'],
  multiImages: { inputName: 'images', urlField: 'imageUrl', jsonField: 'imagesJson', folder: 'iqac-activities' },
  extraFileFields: [
    { inputName: 'docFile', urlField: 'docUrl', publicIdField: 'docPublicId', folder: 'iqac-activities' },
  ],
});

const bestPractices = createCrudController({
  table: TABLES.BEST_PRACTICES,
  moduleName: 'best_practices',
  label: 'Best Practice',
  defaultOrderBy: 'orderNum',
  defaultOrder: 'asc',
  publishedField: 'isPublished',
  queryFilters: ['academicYear'],
  searchFields: ['title', 'objectives', 'context', 'practiceDescription', 'evidenceOfSuccess'],
  allowedFields: [
    'title', 'academicYear', 'objectives', 'context', 'practiceDescription',
    'evidenceOfSuccess', 'challenges', 'resourcesRequired', 'orderNum',
    'isPublished', 'isActive',
  ],
  intFields: ['orderNum'],
  booleanFields: ['isPublished', 'isActive'],
  singleImage: { inputName: 'image', urlField: 'imageUrl', folder: 'best-practices' },
  extraFileFields: [
    { inputName: 'docFile', urlField: 'docUrl', publicIdField: 'docPublicId', folder: 'best-practices' },
  ],
});

const distinctiveness = createCrudController({
  table: TABLES.INSTITUTIONAL_DISTINCTIVENESS,
  moduleName: 'institutional_distinctiveness',
  label: 'Institutional Distinctiveness',
  defaultOrderBy: 'createdAt',
  defaultOrder: 'desc',
  publishedField: 'isPublished',
  queryFilters: ['academicYear'],
  searchFields: ['title', 'institutionalPriority', 'description', 'outcomes'],
  allowedFields: [
    'title', 'institutionalPriority', 'academicYear', 'description',
    'objectives', 'activities', 'outcomes', 'isPublished', 'isActive',
  ],
  booleanFields: ['isPublished', 'isActive'],
  singleImage: { inputName: 'image', urlField: 'imageUrl', folder: 'distinctiveness' },
  extraFileFields: [
    { inputName: 'docFile', urlField: 'docUrl', publicIdField: 'docPublicId', folder: 'distinctiveness' },
  ],
});

const audits = createCrudController({
  table: TABLES.AUDIT_REPORTS,
  moduleName: 'audit_reports',
  label: 'Academic / Administrative Audit Report',
  defaultOrderBy: 'academicYear',
  defaultOrder: 'desc',
  publishedField: 'isPublished',
  queryFilters: ['auditType', 'academicYear'],
  searchFields: ['title', 'auditType', 'academicYear', 'auditors', 'summary'],
  allowedFields: [
    'title', 'auditType', 'academicYear', 'auditDate', 'auditors',
    'summary', 'recommendations', 'isPublished', 'isActive',
  ],
  booleanFields: ['isPublished', 'isActive'],
  singleFile: { inputName: 'file', urlField: 'fileUrl', publicIdField: 'cloudinaryPublicId', folder: 'audit-reports' },
});

module.exports = {
  members,
  meetings,
  minutes,
  actionReports,
  activities,
  bestPractices,
  distinctiveness,
  audits,
};
