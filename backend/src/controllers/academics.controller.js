/**
 * academics.controller.js — Academic Documents (Syllabus, Timetables, Calendar, Exams, Prospectus, Fee Structure, Student Downloads)
 */
const { db } = require('../config/database');
const { createCrudController } = require('../services/crudFactory');
const { TABLES } = require('../utils/constants');

function makeDocTypeController(docType, label) {
  return createCrudController({
    table: TABLES.ACADEMIC_DOCUMENTS,
    moduleName: `academics_${docType}`,
    label,
    fixedFilters: [{ field: 'docType', operator: '==', value: docType }],
    defaultOrderBy: docType === 'calendar' || docType === 'exam_schedule' ? 'eventDate' : 'createdAt',
    defaultOrder: docType === 'calendar' || docType === 'exam_schedule' ? 'asc' : 'desc',
    queryFilters: ['departmentId', 'programmeId', 'academicYear', 'semester', 'category', 'examType'],
    searchFields: ['title', 'description', 'departmentName', 'programmeName', 'academicYear', 'semester'],
    allowedFields: [
      'title', 'description', 'departmentId', 'departmentName', 'programmeId',
      'programmeName', 'academicYear', 'semester', 'category', 'eventDate',
      'examType', 'isActive',
    ],
    fieldAliases: { content: 'description', classGrade: 'semester' },
    intFields: ['departmentId', 'programmeId'],
    booleanFields: ['isActive'],
    nullableFields: ['departmentId', 'programmeId'],
    singleFile: {
      inputName: 'file',
      urlField: 'fileUrl',
      publicIdField: 'cloudinaryPublicId',
      sizeField: 'fileSize',
      folder: docType,
    },
    beforeCreate: async (data) => {
      if (data.departmentId && !data.departmentName) {
        const d = await db.get('SELECT name FROM departments WHERE id = ?', [data.departmentId]);
        if (d) data.departmentName = d.name;
      }
      if (data.programmeId && !data.programmeName) {
        const p = await db.get('SELECT name FROM programmes WHERE id = ?', [data.programmeId]);
        if (p) data.programmeName = p.name;
      }
    },
    beforeUpdate: async (data) => {
      if (data.departmentId && !data.departmentName) {
        const d = await db.get('SELECT name FROM departments WHERE id = ?', [data.departmentId]);
        if (d) data.departmentName = d.name;
      }
      if (data.programmeId && !data.programmeName) {
        const p = await db.get('SELECT name FROM programmes WHERE id = ?', [data.programmeId]);
        if (p) data.programmeName = p.name;
      }
    },
  });
}

const syllabus = makeDocTypeController('syllabus', 'Syllabus');
const timetables = makeDocTypeController('timetable', 'Timetable');
const calendar = makeDocTypeController('calendar', 'Academic Calendar Event');
const exams = makeDocTypeController('exam_schedule', 'Examination Schedule');
const prospectus = makeDocTypeController('prospectus', 'Prospectus');
const feeStructure = makeDocTypeController('fee_structure', 'Fee Structure');
const studentDownloads = makeDocTypeController('student_download', 'Student Download');

module.exports = {
  syllabus,
  timetables,
  calendar,
  exams,
  prospectus,
  feeStructure,
  studentDownloads,
};
