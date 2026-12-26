/**
 * admission.controller.js — College Admission Enquiry Controller
 */
const SqlService = require('../services/sql.service');
const AuditService = require('../services/audit.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { TABLES, SUBMISSION_STATUS, PAGINATION } = require('../utils/constants');

const admissionService = new SqlService(TABLES.ADMISSION_ENQUIRIES);

const create = asyncHandler(async (req, res) => {
  const {
    studentName, mobileNumber, phone, email, city, state,
    interestedProgramme, previousQualification, passingYear,
    message, consentAccepted,
  } = req.body;

  const enquiry = await admissionService.create({
    studentName,
    mobileNumber: mobileNumber || phone,
    email,
    city: city || '',
    state: state || '',
    interestedProgramme,
    previousQualification: previousQualification || '',
    passingYear: passingYear ? String(passingYear) : '',
    message: message || '',
    consentAccepted: consentAccepted === true || consentAccepted === 'true' || consentAccepted === 'on' || consentAccepted === 1,
    status: SUBMISSION_STATUS.NEW,
    submittedFrom: req.headers['origin'] || req.headers['referer'] || 'website',
    ipAddress: req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip,
  });

  ApiResponse.created(res, { id: enquiry.id }, 'Admission enquiry submitted successfully');
});

const getAll = asyncHandler(async (req, res) => {
  const { page, limit, orderBy, order, status, interestedProgramme, search } = req.query;

  const filters = [];
  if (status && status !== 'all') {
    filters.push({ field: 'status', operator: '==', value: status });
  }
  if (interestedProgramme && interestedProgramme !== 'all') {
    filters.push({ field: 'interestedProgramme', operator: '==', value: interestedProgramme });
  }

  const result = await admissionService.getAll({
    page: parseInt(page, 10) || 1,
    limit: Math.min(parseInt(limit, 10) || PAGINATION.MAX_LIMIT, PAGINATION.MAX_LIMIT),
    orderBy: orderBy || 'createdAt',
    order: order || 'desc',
    filters,
    search,
    searchFields: ['studentName', 'email', 'mobileNumber', 'city', 'state', 'interestedProgramme', 'previousQualification'],
  });

  ApiResponse.paginated(res, result.data, result.pagination, 'Admission enquiries fetched');
});

const getById = asyncHandler(async (req, res) => {
  const enquiry = await admissionService.getById(req.params.id);
  ApiResponse.success(res, enquiry, 'Admission enquiry retrieved');
});

const update = asyncHandler(async (req, res) => {
  const { status, adminNotes } = req.body;
  const updateData = {};
  if (status) updateData.status = status;
  if (adminNotes !== undefined) updateData.adminNotes = adminNotes;

  const updated = await admissionService.update(req.params.id, updateData);
  await AuditService.log(req, {
    action: 'UPDATE',
    module: 'admission_enquiries',
    entityId: updated.id,
    summary: `Updated admission enquiry #${updated.id} status to ${updated.status}`,
  });

  ApiResponse.success(res, updated, 'Admission enquiry updated');
});

const remove = asyncHandler(async (req, res) => {
  const result = await admissionService.delete(req.params.id);
  await AuditService.log(req, {
    action: 'DELETE',
    module: 'admission_enquiries',
    entityId: req.params.id,
    summary: `Deleted admission enquiry #${req.params.id}`,
  });
  ApiResponse.success(res, result, 'Admission enquiry deleted');
});

module.exports = { create, getAll, getById, update, remove };
