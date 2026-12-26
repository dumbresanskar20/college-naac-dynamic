/**
 * alumni.controller.js — Private College Alumni Registrations Controller
 */
const SqlService = require('../services/sql.service');
const AuditService = require('../services/audit.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { TABLES, SUBMISSION_STATUS, PAGINATION } = require('../utils/constants');

const alumniService = new SqlService(TABLES.ALUMNI_REGISTRATIONS);

const create = asyncHandler(async (req, res) => {
  const {
    fullName, name, programme, department, passingYear, graduationYear,
    email, mobileNumber, phone, currentOrganization, designation, city,
    message, consentAccepted,
  } = req.body;

  const registration = await alumniService.create({
    fullName: fullName || name,
    programme: programme || '',
    department: department || '',
    passingYear: String(passingYear || graduationYear || ''),
    email,
    mobileNumber: mobileNumber || phone || '',
    currentOrganization: currentOrganization || '',
    designation: designation || '',
    city: city || '',
    message: message || '',
    consentAccepted: consentAccepted === true || consentAccepted === 'true' || consentAccepted === 'on' || consentAccepted === 1,
    status: SUBMISSION_STATUS.NEW,
  });

  ApiResponse.created(res, { id: registration.id }, 'Alumni registration submitted successfully');
});

const getAll = asyncHandler(async (req, res) => {
  const { page, limit, orderBy, order, status, department, passingYear, search } = req.query;
  const filters = [];
  if (status && status !== 'all') filters.push({ field: 'status', operator: '==', value: status });
  if (department && department !== 'all') filters.push({ field: 'department', operator: '==', value: department });
  if (passingYear && passingYear !== 'all') filters.push({ field: 'passingYear', operator: '==', value: passingYear });

  const result = await alumniService.getAll({
    page: parseInt(page, 10) || 1,
    limit: Math.min(parseInt(limit, 10) || PAGINATION.MAX_LIMIT, PAGINATION.MAX_LIMIT),
    orderBy: orderBy || 'createdAt',
    order: order || 'desc',
    filters,
    search,
    searchFields: ['fullName', 'email', 'programme', 'department', 'currentOrganization', 'designation', 'city'],
  });

  ApiResponse.paginated(res, result.data, result.pagination, 'Alumni registrations fetched');
});

const getById = asyncHandler(async (req, res) => {
  const registration = await alumniService.getById(req.params.id);
  ApiResponse.success(res, registration, 'Alumni registration retrieved');
});

const update = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const updated = await alumniService.update(req.params.id, { status });
  await AuditService.log(req, {
    action: 'UPDATE',
    module: 'alumni_registrations',
    entityId: updated.id,
    summary: `Updated alumni registration #${updated.id} status to ${status}`,
  });
  ApiResponse.success(res, updated, 'Alumni registration updated');
});

const remove = asyncHandler(async (req, res) => {
  const result = await alumniService.delete(req.params.id);
  await AuditService.log(req, {
    action: 'DELETE',
    module: 'alumni_registrations',
    entityId: req.params.id,
    summary: `Deleted alumni registration #${req.params.id}`,
  });
  ApiResponse.success(res, result, 'Alumni registration deleted');
});

module.exports = { create, getAll, getById, update, remove };
