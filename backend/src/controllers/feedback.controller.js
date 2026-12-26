/**
 * feedback.controller.js — Stakeholder Feedback Submissions (Private) & Aggregate Summary / Published Reports (Public)
 *
 * Security rule: Individual feedback responses are NEVER exposed on public APIs.
 */
const { db } = require('../config/database');
const { createCrudController } = require('../services/crudFactory');
const SqlService = require('../services/sql.service');
const AuditService = require('../services/audit.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { TABLES, PAGINATION } = require('../utils/constants');

const responseService = new SqlService(TABLES.FEEDBACK_RESPONSES);

const reports = createCrudController({
  table: TABLES.FEEDBACK_REPORTS,
  moduleName: 'feedback_reports',
  label: 'Feedback / Action Taken Report',
  defaultOrderBy: 'academicYear',
  defaultOrder: 'desc',
  publishedField: 'isPublished',
  queryFilters: ['stakeholderType', 'reportType', 'academicYear'],
  searchFields: ['title', 'academicYear', 'departmentName', 'summary'],
  allowedFields: [
    'stakeholderType', 'reportType', 'title', 'academicYear',
    'departmentName', 'summary', 'isPublished', 'isActive',
  ],
  booleanFields: ['isPublished', 'isActive'],
  singleFile: { inputName: 'file', urlField: 'fileUrl', publicIdField: 'cloudinaryPublicId', folder: 'feedback-reports' },
});

const submitFeedback = asyncHandler(async (req, res) => {
  const {
    stakeholderType, academicYear, departmentId, departmentName,
    programmeName, respondentName, respondentEmail, organizationName,
    ratings, suggestions, consentAccepted,
  } = req.body;

  let resolvedDeptName = departmentName || '';
  if (departmentId && !resolvedDeptName) {
    const dept = await db.get('SELECT name FROM departments WHERE id = ?', [Number(departmentId)]);
    if (dept) resolvedDeptName = dept.name;
  }

  const parsedRatings = typeof ratings === 'string' ? JSON.parse(ratings) : (ratings || {});
  const numericVals = Object.values(parsedRatings).map(Number).filter((n) => !Number.isNaN(n) && n >= 1 && n <= 5);
  const overallRating = numericVals.length > 0
    ? Number((numericVals.reduce((a, b) => a + b, 0) / numericVals.length).toFixed(2))
    : null;

  const created = await responseService.create({
    stakeholderType,
    academicYear,
    departmentId: departmentId ? Number(departmentId) : null,
    departmentName: resolvedDeptName,
    programmeName: programmeName || '',
    respondentName: respondentName || '',
    respondentEmail: respondentEmail || '',
    organizationName: organizationName || '',
    ratingsJson: JSON.stringify(parsedRatings),
    overallRating,
    suggestions: suggestions || '',
    consentAccepted: consentAccepted === true || consentAccepted === 'true' || consentAccepted === 'on' || consentAccepted === 1,
    ipAddress: req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip,
  });

  ApiResponse.created(res, { id: created.id }, 'Thank you! Your feedback has been recorded confidentially.');
});

/**
 * GET /api/feedback/summary — Public aggregate counts & average ratings only (zero individual rows)
 */
const getAggregateSummary = asyncHandler(async (req, res) => {
  const { academicYear, departmentId } = req.query;
  const where = ['1 = 1'];
  const params = [];
  if (academicYear && academicYear !== 'all') {
    where.push('academic_year = ?');
    params.push(academicYear);
  }
  if (departmentId && departmentId !== 'all') {
    where.push('department_id = ?');
    params.push(Number(departmentId));
  }

  const rows = await db.all(
    `SELECT stakeholder_type, COUNT(*) AS response_count, ROUND(AVG(overall_rating), 2) AS avg_rating
     FROM feedback_responses
     WHERE ${where.join(' AND ')}
     GROUP BY stakeholder_type`,
    params
  );

  const byYear = await db.all(
    `SELECT academic_year, COUNT(*) AS response_count, ROUND(AVG(overall_rating), 2) AS avg_rating
     FROM feedback_responses
     GROUP BY academic_year
     ORDER BY academic_year DESC`
  );

  const totalResponses = rows.reduce((acc, r) => acc + Number(r.response_count || 0), 0);

  ApiResponse.success(res, {
    totalResponses,
    byStakeholder: rows.map((r) => ({
      stakeholderType: r.stakeholder_type,
      responseCount: Number(r.response_count),
      averageRating: r.avg_rating !== null ? Number(r.avg_rating) : null,
    })),
    byAcademicYear: byYear.map((r) => ({
      academicYear: r.academic_year,
      responseCount: Number(r.response_count),
      averageRating: r.avg_rating !== null ? Number(r.avg_rating) : null,
    })),
  }, 'Aggregate feedback summary fetched');
});

/**
 * GET /api/feedback/responses — Admin-only private responses list with filters
 */
const getAllResponses = asyncHandler(async (req, res) => {
  const { page, limit, stakeholderType, academicYear, departmentId, search } = req.query;
  const filters = [];
  if (stakeholderType && stakeholderType !== 'all') filters.push({ field: 'stakeholderType', operator: '==', value: stakeholderType });
  if (academicYear && academicYear !== 'all') filters.push({ field: 'academicYear', operator: '==', value: academicYear });
  if (departmentId && departmentId !== 'all') filters.push({ field: 'departmentId', operator: '==', value: Number(departmentId) });

  const result = await responseService.getAll({
    page: parseInt(page, 10) || 1,
    limit: Math.min(parseInt(limit, 10) || PAGINATION.MAX_LIMIT, PAGINATION.MAX_LIMIT),
    orderBy: 'createdAt',
    order: 'desc',
    filters,
    search,
    searchFields: ['respondentName', 'respondentEmail', 'departmentName', 'programmeName', 'organizationName', 'suggestions'],
  });

  const formatted = result.data.map((r) => {
    let ratings = {};
    try { ratings = JSON.parse(r.ratingsJson || '{}'); } catch {}
    return { ...r, ratings };
  });

  ApiResponse.paginated(res, formatted, result.pagination, 'Feedback responses fetched');
});

const deleteResponse = asyncHandler(async (req, res) => {
  const result = await responseService.delete(req.params.id);
  await AuditService.log(req, {
    action: 'DELETE',
    module: 'feedback_responses',
    entityId: req.params.id,
    summary: `Deleted feedback response #${req.params.id}`,
  });
  ApiResponse.success(res, result, 'Feedback response deleted');
});

module.exports = {
  submitFeedback,
  getAggregateSummary,
  getAllResponses,
  deleteResponse,
  reports,
};
