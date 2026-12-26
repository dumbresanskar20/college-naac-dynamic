/**
 * naac.controller.js — NAAC Accreditation Frameworks, Cycles, Criteria, Key Indicators, Metrics, Documents, Reports & Certificates
 */
const { db } = require('../config/database');
const { createCrudController } = require('../services/crudFactory');
const { rowToCamel } = require('../services/sql.service');
const AuditService = require('../services/audit.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { TABLES, PAGINATION } = require('../utils/constants');
const { NotFoundError, BadRequestError } = require('../utils/ApiError');

const frameworks = createCrudController({
  table: TABLES.ACCREDITATION_FRAMEWORKS,
  moduleName: 'naac_frameworks',
  label: 'Accreditation Framework',
  defaultOrderBy: 'id',
  defaultOrder: 'asc',
  searchFields: ['name', 'code', 'version', 'institutionType', 'description'],
  allowedFields: ['name', 'code', 'version', 'institutionType', 'description', 'isDefault', 'isActive'],
  booleanFields: ['isDefault', 'isActive'],
});

const cycles = createCrudController({
  table: TABLES.ACCREDITATION_CYCLES,
  moduleName: 'naac_cycles',
  label: 'Accreditation Cycle',
  defaultOrderBy: 'cycleNumber',
  defaultOrder: 'desc',
  publishedField: 'isPublished',
  publishedValue: true,
  queryFilters: ['frameworkId', 'isCurrent'],
  searchFields: ['cycleName', 'accreditationStatus', 'gradeOrLevel', 'remarks'],
  allowedFields: [
    'frameworkId', 'cycleName', 'cycleNumber', 'accreditationStatus',
    'gradeOrLevel', 'cgpa', 'accreditationDate', 'validityPeriod',
    'remarks', 'isCurrent', 'isPublished', 'isActive',
  ],
  intFields: ['frameworkId', 'cycleNumber'],
  booleanFields: ['isCurrent', 'isPublished', 'isActive'],
});

const criteria = createCrudController({
  table: TABLES.NAAC_CRITERIA,
  moduleName: 'naac_criteria',
  label: 'NAAC Criterion / Attribute',
  defaultOrderBy: 'displayOrder',
  defaultOrder: 'asc',
  queryFilters: ['frameworkId', 'criterionNumber', 'criterionCode'],
  searchFields: ['title', 'shortName', 'criterionCode', 'description'],
  allowedFields: [
    'frameworkId', 'criterionNumber', 'criterionCode', 'title', 'shortName',
    'description', 'weightage', 'displayOrder', 'isActive',
  ],
  intFields: ['frameworkId', 'criterionNumber', 'displayOrder'],
  booleanFields: ['isActive'],
});

const keyIndicators = createCrudController({
  table: TABLES.NAAC_KEY_INDICATORS,
  moduleName: 'naac_key_indicators',
  label: 'NAAC Key Indicator',
  defaultOrderBy: 'displayOrder',
  defaultOrder: 'asc',
  queryFilters: ['criterionId'],
  searchFields: ['indicatorCode', 'title', 'description'],
  allowedFields: ['criterionId', 'indicatorCode', 'title', 'description', 'displayOrder', 'isActive'],
  intFields: ['criterionId', 'displayOrder'],
  booleanFields: ['isActive'],
});

const metricsCrud = createCrudController({
  table: TABLES.NAAC_METRICS,
  moduleName: 'naac_metrics',
  label: 'NAAC Metric',
  defaultOrderBy: 'displayOrder',
  defaultOrder: 'asc',
  publicStatusField: 'publicationStatus',
  publicStatusValue: 'published',
  queryFilters: ['frameworkId', 'cycleId', 'criterionId', 'keyIndicatorId', 'academicYear', 'departmentId', 'publicationStatus', 'internalStatus'],
  searchFields: ['metricNumber', 'metricTitle', 'metricDescription', 'coordinatorName', 'academicYear'],
  allowedFields: [
    'frameworkId', 'cycleId', 'criterionId', 'keyIndicatorId', 'metricNumber',
    'metricTitle', 'metricType', 'metricDescription', 'academicYear', 'departmentId',
    'coordinatorName', 'externalLinksJson', 'supportingDocsJson',
    'internalStatus', 'publicationStatus', 'displayOrder', 'isActive',
  ],
  intFields: ['frameworkId', 'cycleId', 'criterionId', 'keyIndicatorId', 'departmentId', 'displayOrder'],
  booleanFields: ['isActive'],
  nullableFields: ['cycleId', 'keyIndicatorId', 'departmentId'],
});

const naacDocuments = createCrudController({
  table: TABLES.NAAC_DOCUMENTS,
  moduleName: 'naac_documents',
  label: 'NAAC Supporting Document',
  defaultOrderBy: 'createdAt',
  defaultOrder: 'desc',
  publicStatusField: 'publicationStatus',
  publicStatusValue: 'published',
  visibilityField: 'visibility',
  queryFilters: ['metricId', 'criterionId', 'cycleId', 'departmentId', 'academicYear', 'publicationStatus', 'visibility'],
  searchFields: ['title', 'description', 'academicYear'],
  allowedFields: [
    'metricId', 'criterionId', 'cycleId', 'departmentId', 'documentId',
    'title', 'description', 'academicYear', 'externalUrl',
    'visibility', 'publicationStatus', 'isActive',
  ],
  intFields: ['metricId', 'criterionId', 'cycleId', 'departmentId', 'documentId'],
  booleanFields: ['isActive'],
  nullableFields: ['metricId', 'criterionId', 'cycleId', 'departmentId', 'documentId'],
  singleFile: { inputName: 'file', urlField: 'fileUrl', publicIdField: 'cloudinaryPublicId', folder: 'naac-documents' },
});

const reports = createCrudController({
  table: TABLES.NAAC_REPORTS,
  moduleName: 'naac_reports',
  label: 'NAAC Report',
  defaultOrderBy: 'createdAt',
  defaultOrder: 'desc',
  publicStatusField: 'publicationStatus',
  publicStatusValue: 'published',
  visibilityField: 'visibility',
  queryFilters: ['reportType', 'cycleId', 'criterionId', 'academicYear', 'submissionYear', 'publicationStatus'],
  searchFields: ['title', 'reportType', 'academicYear', 'submissionYear', 'summary'],
  allowedFields: [
    'reportType', 'title', 'cycleId', 'criterionId', 'academicYear',
    'submissionYear', 'publicationDate', 'summary', 'aggregateMetricsJson',
    'externalUrl', 'visibility', 'publicationStatus', 'isActive',
  ],
  intFields: ['cycleId', 'criterionId'],
  booleanFields: ['isActive'],
  nullableFields: ['cycleId', 'criterionId'],
  singleFile: { inputName: 'file', urlField: 'fileUrl', publicIdField: 'cloudinaryPublicId', folder: 'naac-reports' },
});

const certificates = createCrudController({
  table: TABLES.ACCREDITATION_CERTIFICATES,
  moduleName: 'accreditation_certificates',
  label: 'Accreditation Certificate',
  defaultOrderBy: 'createdAt',
  defaultOrder: 'desc',
  publicStatusField: 'publicationStatus',
  publicStatusValue: 'published',
  queryFilters: ['cycleId', 'publicationStatus'],
  searchFields: ['title', 'authority', 'cycleLabel', 'gradeOrLevel'],
  allowedFields: [
    'title', 'authority', 'cycleId', 'cycleLabel', 'gradeOrLevel', 'cgpa',
    'accreditationDate', 'validityPeriod', 'remarks', 'publicationStatus', 'isActive',
  ],
  intFields: ['cycleId'],
  booleanFields: ['isActive'],
  nullableFields: ['cycleId'],
  singleFile: { inputName: 'file', urlField: 'certificateUrl', publicIdField: 'cloudinaryPublicId', folder: 'naac-certificates' },
});

/**
 * GET /api/naac/metrics/joined — Enriched metrics with framework, cycle, criterion, indicator, department names and linked public documents
 */
const listJoinedMetrics = asyncHandler(async (req, res) => {
  const { frameworkId, cycleId, criterionId, criterionCode, academicYear, departmentId, search } = req.query;
  const where = ["m.is_active = 1", "m.publication_status = 'published'"];
  const params = [];

  if (frameworkId && frameworkId !== 'all') {
    where.push('m.framework_id = ?');
    params.push(Number(frameworkId));
  }
  if (cycleId && cycleId !== 'all') {
    where.push('m.cycle_id = ?');
    params.push(Number(cycleId));
  }
  if (criterionId && criterionId !== 'all') {
    where.push('m.criterion_id = ?');
    params.push(Number(criterionId));
  }
  if (criterionCode && criterionCode !== 'all') {
    where.push('c.criterion_code = ?');
    params.push(criterionCode);
  }
  if (academicYear && academicYear !== 'all') {
    where.push('m.academic_year = ?');
    params.push(academicYear);
  }
  if (departmentId && departmentId !== 'all') {
    where.push('m.department_id = ?');
    params.push(Number(departmentId));
  }
  if (search) {
    where.push('(m.metric_number LIKE ? OR m.metric_title LIKE ? OR m.metric_description LIKE ?)');
    const q = `%${search.trim()}%`;
    params.push(q, q, q);
  }

  const rows = await db.all(
    `SELECT m.*, f.name AS framework_name, f.code AS framework_code,
            cy.cycle_name, c.criterion_number, c.criterion_code, c.title AS criterion_title,
            ki.indicator_code, ki.title AS indicator_title, d.name AS department_name
     FROM naac_metrics m
     LEFT JOIN accreditation_frameworks f ON f.id = m.framework_id
     LEFT JOIN accreditation_cycles cy ON cy.id = m.cycle_id
     LEFT JOIN naac_criteria c ON c.id = m.criterion_id
     LEFT JOIN naac_key_indicators ki ON ki.id = m.key_indicator_id
     LEFT JOIN departments d ON d.id = m.department_id
     WHERE ${where.join(' AND ')}
     ORDER BY c.display_order ASC, m.display_order ASC, m.metric_number ASC`,
    params
  );

  // Attach public NAAC supporting documents for matching metrics
  const docsRows = await db.all(
    `SELECT * FROM naac_documents
     WHERE is_active = 1 AND publication_status = 'published' AND visibility = 'public'`
  );
  const docsByMetric = {};
  for (const d of docsRows) {
    if (d.metric_id) {
      if (!docsByMetric[d.metric_id]) docsByMetric[d.metric_id] = [];
      docsByMetric[d.metric_id].push(rowToCamel(d));
    }
  }

  const result = rows.map((r) => {
    const item = rowToCamel(r);
    item.documents = docsByMetric[item.id] || [];
    try {
      item.externalLinks = item.externalLinksJson ? JSON.parse(item.externalLinksJson) : [];
    } catch {
      item.externalLinks = [];
    }
    return item;
  });

  ApiResponse.success(res, result, 'NAAC metrics fetched');
});

/**
 * GET /api/naac/criteria/:codeOrId/detail — Full criterion detail with key indicators, published metrics, and supporting documents
 */
const getCriterionDetail = asyncHandler(async (req, res) => {
  const key = String(req.params.codeOrId || '').trim();
  const frameworkId = req.query.frameworkId ? Number(req.query.frameworkId) : null;
  const isNumeric = /^\d+$/.test(key);

  let critRow;
  if (isNumeric) {
    critRow = await db.get('SELECT * FROM naac_criteria WHERE id = ? AND is_active = 1 LIMIT 1', [Number(key)]);
  } else if (frameworkId) {
    critRow = await db.get(
      'SELECT * FROM naac_criteria WHERE UPPER(criterion_code) = UPPER(?) AND framework_id = ? AND is_active = 1 LIMIT 1',
      [key, frameworkId]
    );
  } else {
    critRow = await db.get(
      `SELECT c.* FROM naac_criteria c
       JOIN accreditation_frameworks f ON f.id = c.framework_id
       WHERE UPPER(c.criterion_code) = UPPER(?) AND c.is_active = 1
       ORDER BY f.is_default DESC, c.id ASC LIMIT 1`,
      [key]
    );
  }

  if (!critRow) {
    throw new NotFoundError('NAAC Criterion');
  }

  const criterion = rowToCamel(critRow);
  const [framework, indicators, metricsRows, docsRows] = await Promise.all([
    db.get('SELECT * FROM accreditation_frameworks WHERE id = ?', [criterion.frameworkId]),
    db.all('SELECT * FROM naac_key_indicators WHERE criterion_id = ? AND is_active = 1 ORDER BY display_order ASC, id ASC', [criterion.id]),
    db.all(
      `SELECT m.*, cy.cycle_name, d.name AS department_name, ki.indicator_code, ki.title AS indicator_title
       FROM naac_metrics m
       LEFT JOIN accreditation_cycles cy ON cy.id = m.cycle_id
       LEFT JOIN departments d ON d.id = m.department_id
       LEFT JOIN naac_key_indicators ki ON ki.id = m.key_indicator_id
       WHERE m.criterion_id = ? AND m.is_active = 1 AND m.publication_status = 'published'
       ORDER BY m.display_order ASC, m.metric_number ASC`,
      [criterion.id]
    ),
    db.all(
      `SELECT nd.*, d.name AS department_name, cy.cycle_name
       FROM naac_documents nd
       LEFT JOIN departments d ON d.id = nd.department_id
       LEFT JOIN accreditation_cycles cy ON cy.id = nd.cycle_id
       WHERE nd.criterion_id = ? AND nd.is_active = 1 AND nd.publication_status = 'published' AND nd.visibility = 'public'
       ORDER BY nd.academic_year DESC, nd.id DESC`,
      [criterion.id]
    ),
  ]);

  ApiResponse.success(res, {
    framework: framework ? rowToCamel(framework) : null,
    criterion,
    keyIndicators: indicators.map(rowToCamel),
    metrics: metricsRows.map(rowToCamel),
    documents: docsRows.map(rowToCamel),
  }, 'NAAC criterion details fetched');
});

/**
 * PATCH /api/naac/metrics/:id/status — Review & publish/archive workflow control
 */
const updateMetricPublication = asyncHandler(async (req, res) => {
  const { publicationStatus, internalStatus } = req.body;
  const allowedPub = ['draft', 'under_review', 'published', 'archived'];
  if (publicationStatus && !allowedPub.includes(publicationStatus)) {
    throw new BadRequestError('Invalid publication status');
  }
  const existing = await metricsCrud.service.getById(req.params.id);
  const updateData = {};
  if (publicationStatus) updateData.publicationStatus = publicationStatus;
  if (internalStatus) updateData.internalStatus = internalStatus;

  const updated = await metricsCrud.service.update(req.params.id, updateData);
  await AuditService.log(req, {
    action: publicationStatus === 'published' ? 'PUBLISH' : 'UPDATE',
    module: 'naac_metrics',
    entityId: updated.id,
    summary: `Updated NAAC metric ${existing.metricNumber} status to ${publicationStatus || internalStatus}`,
  });
  ApiResponse.success(res, updated, 'Metric status updated');
});

/**
 * GET /api/naac/overview — Public NAAC overview (frameworks, published cycles, certificates, criteria summary)
 */
const getPublicNaacOverview = asyncHandler(async (req, res) => {
  const [fwRows, cycleRows, certRows, critRows, ssrRows, aqarRows] = await Promise.all([
    db.all('SELECT * FROM accreditation_frameworks WHERE is_active = 1 ORDER BY is_default DESC, id ASC'),
    db.all(
      `SELECT c.*, f.name AS framework_name, f.code AS framework_code
       FROM accreditation_cycles c
       LEFT JOIN accreditation_frameworks f ON f.id = c.framework_id
       WHERE c.is_active = 1 AND c.is_published = 1
       ORDER BY c.is_current DESC, c.cycle_number DESC`
    ),
    db.all("SELECT * FROM accreditation_certificates WHERE is_active = 1 AND publication_status = 'published' ORDER BY accreditation_date DESC"),
    db.all('SELECT * FROM naac_criteria WHERE is_active = 1 ORDER BY framework_id ASC, display_order ASC'),
    db.all("SELECT * FROM naac_reports WHERE report_type = 'SSR' AND is_active = 1 AND publication_status = 'published' AND visibility = 'public' ORDER BY submission_year DESC"),
    db.all("SELECT * FROM naac_reports WHERE report_type = 'AQAR' AND is_active = 1 AND publication_status = 'published' AND visibility = 'public' ORDER BY academic_year DESC"),
  ]);

  ApiResponse.success(res, {
    frameworks: fwRows.map(rowToCamel),
    cycles: cycleRows.map(rowToCamel),
    certificates: certRows.map(rowToCamel),
    criteria: critRows.map(rowToCamel),
    ssrReports: ssrRows.map(rowToCamel),
    aqarReports: aqarRows.map(rowToCamel),
  }, 'NAAC overview fetched');
});

module.exports = {
  frameworks,
  cycles,
  criteria,
  keyIndicators,
  metrics: {
    ...metricsCrud,
    listJoined: listJoinedMetrics,
    updatePublication: updateMetricPublication,
  },
  naacDocuments,
  reports,
  certificates,
  getCriterionDetail,
  getPublicNaacOverview,
};
