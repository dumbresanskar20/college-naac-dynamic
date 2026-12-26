/**
 * college.controller.js — College Profile, Homepage Banners, Principal Message, Governing Body & Milestones
 */
const { db } = require('../config/database');
const { createCrudController } = require('../services/crudFactory');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { TABLES } = require('../utils/constants');

const banners = createCrudController({
  table: TABLES.HOMEPAGE_BANNERS,
  moduleName: 'homepage_banners',
  label: 'Homepage Banner',
  defaultOrderBy: 'orderNum',
  defaultOrder: 'asc',
  searchFields: ['title', 'badgeText', 'subtitle'],
  allowedFields: [
    'badgeText', 'title', 'subtitle', 'primaryCtaLabel', 'primaryCtaUrl',
    'secondaryCtaLabel', 'secondaryCtaUrl', 'orderNum', 'isActive',
  ],
  intFields: ['orderNum'],
  booleanFields: ['isActive'],
  singleImage: { inputName: 'image', urlField: 'imageUrl', publicIdField: 'cloudinaryPublicId', folder: 'banners' },
});

const principalMessages = createCrudController({
  table: TABLES.PRINCIPAL_MESSAGES,
  moduleName: 'principal_messages',
  label: "Principal's Message",
  defaultOrderBy: 'createdAt',
  defaultOrder: 'desc',
  searchFields: ['principalName', 'title', 'message'],
  allowedFields: [
    'principalName', 'qualification', 'designation', 'title', 'quote',
    'message', 'tenureFrom', 'email', 'isActive',
  ],
  booleanFields: ['isActive'],
  singleImage: { inputName: 'photo', urlField: 'photoUrl', publicIdField: 'cloudinaryPublicId', folder: 'leadership' },
});

const governingBody = createCrudController({
  table: TABLES.GOVERNING_BODY,
  moduleName: 'governing_body',
  label: 'Governing Body / Management Member',
  defaultOrderBy: 'orderNum',
  defaultOrder: 'asc',
  queryFilters: ['memberGroup'],
  searchFields: ['name', 'designation', 'organizationRole', 'bio'],
  allowedFields: [
    'name', 'designation', 'memberGroup', 'organizationRole',
    'qualification', 'bio', 'orderNum', 'isActive',
  ],
  intFields: ['orderNum'],
  booleanFields: ['isActive'],
  singleImage: { inputName: 'photo', urlField: 'photoUrl', publicIdField: 'cloudinaryPublicId', folder: 'leadership' },
});

const milestones = createCrudController({
  table: TABLES.INSTITUTIONAL_MILESTONES,
  moduleName: 'institutional_milestones',
  label: 'Institutional Milestone',
  defaultOrderBy: 'orderNum',
  defaultOrder: 'asc',
  queryFilters: ['category'],
  searchFields: ['yearLabel', 'title', 'description'],
  allowedFields: ['yearLabel', 'title', 'description', 'category', 'orderNum', 'isActive'],
  intFields: ['orderNum'],
  booleanFields: ['isActive'],
});

/**
 * GET /api/college/overview — Aggregated public homepage stats & institutional highlights
 */
const getPublicOverview = asyncHandler(async (req, res) => {
  const [
    deptRow,
    progRow,
    facultyRow,
    pubRow,
    mouRow,
    placedRow,
    activeCycle,
    principalMsg,
  ] = await Promise.all([
    db.get('SELECT COUNT(*) AS count FROM departments WHERE is_active = 1'),
    db.get('SELECT COUNT(*) AS count FROM programmes WHERE is_active = 1'),
    db.get("SELECT COUNT(*) AS count FROM faculty WHERE is_active = 1 AND staff_category = 'teaching'"),
    db.get('SELECT COUNT(*) AS count FROM research_publications WHERE is_active = 1 AND is_published = 1'),
    db.get('SELECT COUNT(*) AS count FROM mou_collaborations WHERE is_active = 1 AND is_published = 1'),
    db.get('SELECT COALESCE(SUM(students_placed), 0) AS totalPlaced FROM placements WHERE is_active = 1 AND is_published = 1'),
    db.get(
      `SELECT c.id, c.cycle_name, c.accreditation_status, c.grade_or_level, c.cgpa,
              c.accreditation_date, c.validity_period, f.name AS framework_name, f.code AS framework_code
       FROM accreditation_cycles c
       LEFT JOIN accreditation_frameworks f ON f.id = c.framework_id
       WHERE c.is_active = 1 AND c.is_published = 1
       ORDER BY c.is_current DESC, c.cycle_number DESC LIMIT 1`
    ),
    db.get('SELECT * FROM principal_messages WHERE is_active = 1 ORDER BY updated_at DESC LIMIT 1'),
  ]);

  ApiResponse.success(res, {
    stats: {
      departments: Number(deptRow?.count || 0),
      programmes: Number(progRow?.count || 0),
      faculty: Number(facultyRow?.count || 0),
      publications: Number(pubRow?.count || 0),
      collaborations: Number(mouRow?.count || 0),
      studentsPlaced: Number(placedRow?.totalPlaced || 0),
    },
    naacSummary: activeCycle ? {
      cycleName: activeCycle.cycle_name,
      frameworkName: activeCycle.framework_name,
      frameworkCode: activeCycle.framework_code,
      status: activeCycle.accreditation_status,
      gradeOrLevel: activeCycle.grade_or_level,
      cgpa: activeCycle.cgpa,
      accreditationDate: activeCycle.accreditation_date,
      validityPeriod: activeCycle.validity_period,
    } : null,
    principalMessage: principalMsg ? {
      id: principalMsg.id,
      principalName: principalMsg.principal_name,
      qualification: principalMsg.qualification,
      designation: principalMsg.designation,
      photoUrl: principalMsg.photo_url,
      title: principalMsg.title,
      quote: principalMsg.quote,
      message: principalMsg.message,
      tenureFrom: principalMsg.tenure_from,
      email: principalMsg.email,
    } : null,
  }, 'College overview fetched');
});

module.exports = {
  banners,
  principalMessages,
  governingBody,
  milestones,
  getPublicOverview,
};
