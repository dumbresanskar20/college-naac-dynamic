/**
 * departments.controller.js — Department Management & Rich Department Detail Page API
 */
const { db } = require('../config/database');
const { createCrudController } = require('../services/crudFactory');
const { rowToCamel } = require('../services/sql.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { TABLES } = require('../utils/constants');
const { NotFoundError } = require('../utils/ApiError');
const { departmentPhone } = require('../validators/academics.validator');

function formatDepartment(dept) {
  return { ...dept, contactInfo: departmentPhone(dept.contactInfo) };
}

const deptCrud = createCrudController({
  table: TABLES.DEPARTMENTS,
  moduleName: 'departments',
  label: 'Department',
  defaultOrderBy: 'orderNum',
  defaultOrder: 'asc',
  slugSource: 'name',
  searchFields: ['name', 'code', 'hodName', 'description'],
  queryFilters: ['status'],
  allowedFields: [
    'name', 'code', 'slug', 'description', 'establishmentYear',
    'hodName', 'hodMessage', 'vision', 'mission', 'contactInfo',
    'email', 'orderNum', 'status', 'isActive',
  ],
  intFields: ['orderNum'],
  booleanFields: ['isActive'],
  singleImage: { inputName: 'image', urlField: 'imageUrl', publicIdField: 'cloudinaryPublicId', folder: 'departments' },
  extraFileFields: [
    { inputName: 'hodPhoto', urlField: 'hodPhotoUrl', publicIdField: 'hodCloudinaryPublicId', folder: 'departments' },
  ],
  beforeCreate: (data) => {
    if (data.status === 'inactive') data.isActive = false;
    else if (data.isActive === undefined) data.isActive = true;
    if (!data.status) data.status = data.isActive ? 'active' : 'inactive';
  },
  afterFormat: formatDepartment,
  beforeUpdate: (data, existing) => {
    // Preserve legacy contact details when editing other department fields.
    if (data.contactInfo === departmentPhone(existing.contactInfo)) delete data.contactInfo;
    if (data.status === 'inactive') data.isActive = false;
    else if (data.status === 'active') data.isActive = true;
  },
});

/**
 * GET /api/departments/:slugOrId — Full department profile with related programmes, faculty, labs, syllabus, timetable, research, achievements, events, gallery, documents
 */
const getDepartmentDetail = asyncHandler(async (req, res) => {
  const key = String(req.params.slugOrId || '').trim();
  const isNumeric = /^\d+$/.test(key);
  const deptRow = await db.get(
    isNumeric
      ? 'SELECT * FROM departments WHERE id = ? LIMIT 1'
      : 'SELECT * FROM departments WHERE slug = ? OR LOWER(code) = LOWER(?) LIMIT 1',
    isNumeric ? [Number(key)] : [key, key]
  );

  if (!deptRow || (!req.user && deptRow.is_active === 0)) {
    throw new NotFoundError('Department');
  }

  const dept = formatDepartment(rowToCamel(deptRow));
  const deptId = dept.id;

  const [
    programmes,
    faculty,
    labs,
    academicDocs,
    publications,
    projects,
    achievements,
    events,
    gallery,
    documents,
  ] = await Promise.all([
    db.all('SELECT * FROM programmes WHERE department_id = ? AND is_active = 1 ORDER BY order_num ASC, id ASC', [deptId]),
    db.all("SELECT * FROM faculty WHERE department_id = ? AND is_active = 1 ORDER BY order_num ASC, id ASC", [deptId]),
    db.all('SELECT * FROM infrastructure WHERE department_id = ? AND is_active = 1 ORDER BY order_num ASC, id ASC', [deptId]),
    db.all('SELECT * FROM academic_documents WHERE department_id = ? AND is_active = 1 ORDER BY created_at DESC', [deptId]),
    db.all('SELECT * FROM research_publications WHERE department_id = ? AND is_active = 1 AND is_published = 1 ORDER BY publication_year DESC, id DESC', [deptId]),
    db.all('SELECT * FROM research_projects WHERE department_id = ? AND is_active = 1 AND is_published = 1 ORDER BY start_date DESC, id DESC', [deptId]),
    db.all('SELECT * FROM student_achievements WHERE department_id = ? AND is_active = 1 ORDER BY achievement_date DESC, id DESC LIMIT 20', [deptId]),
    db.all('SELECT * FROM upcoming_events WHERE department_id = ? AND is_active = 1 ORDER BY event_date DESC LIMIT 20', [deptId]),
    db.all('SELECT * FROM gallery WHERE department_id = ? AND is_active = 1 ORDER BY created_at DESC LIMIT 20', [deptId]),
    db.all(
      `SELECT id, document_key, title, description, category_slug, academic_year, file_name, mime_type, file_size, version_number, created_at
       FROM documents
       WHERE department_id = ? AND is_active = 1 AND visibility = 'public' AND publication_status = 'published'
       ORDER BY created_at DESC`,
      [deptId]
    ),
  ]);

  const mappedAcademicDocs = academicDocs.map(rowToCamel);

  ApiResponse.success(res, {
    department: dept,
    programmes: programmes.map(rowToCamel),
    faculty: faculty.map((f) => {
      const c = rowToCamel(f);
      return { ...c, photoUrl: c.imageUrl || '' };
    }),
    laboratories: labs.map(rowToCamel),
    syllabus: mappedAcademicDocs.filter((d) => d.docType === 'syllabus'),
    timetables: mappedAcademicDocs.filter((d) => d.docType === 'timetable'),
    otherAcademicDocs: mappedAcademicDocs.filter((d) => !['syllabus', 'timetable'].includes(d.docType)),
    research: {
      publications: publications.map(rowToCamel),
      projects: projects.map(rowToCamel),
    },
    achievements: achievements.map(rowToCamel),
    events: events.map(rowToCamel),
    gallery: gallery.map(rowToCamel),
    documents: documents.map((d) => {
      const c = rowToCamel(d);
      return { ...c, downloadUrl: `/api/documents/file/${c.documentKey}` };
    }),
  }, 'Department profile retrieved');
});

module.exports = {
  ...deptCrud,
  getDepartmentDetail,
};
