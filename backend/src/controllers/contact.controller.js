/**
 * contact.controller.js — Contact Inquiries Controller
 */
const SqlService = require('../services/sql.service');
const AuditService = require('../services/audit.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { TABLES, SUBMISSION_STATUS, PAGINATION } = require('../utils/constants');

const contactService = new SqlService(TABLES.CONTACT_INQUIRIES);

const create = asyncHandler(async (req, res) => {
  const { name, email, phone, subject, message } = req.body;

  const inquiry = await contactService.create({
    name,
    email,
    phone: phone || '',
    subject,
    message,
    status: SUBMISSION_STATUS.NEW,
    submittedFrom: req.headers['origin'] || req.headers['referer'] || 'website',
    ipAddress: req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip,
  });

  ApiResponse.created(res, { id: inquiry.id }, 'Contact message submitted successfully');
});

const getAll = asyncHandler(async (req, res) => {
  const { page, limit, orderBy, order, status, search } = req.query;
  const filters = [];
  if (status && status !== 'all') {
    filters.push({ field: 'status', operator: '==', value: status });
  }

  const result = await contactService.getAll({
    page: parseInt(page, 10) || 1,
    limit: Math.min(parseInt(limit, 10) || PAGINATION.MAX_LIMIT, PAGINATION.MAX_LIMIT),
    orderBy: orderBy || 'createdAt',
    order: order || 'desc',
    filters,
    search,
    searchFields: ['name', 'email', 'subject', 'message'],
  });

  ApiResponse.paginated(res, result.data, result.pagination, 'Contact messages fetched');
});

const getById = asyncHandler(async (req, res) => {
  const inquiry = await contactService.getById(req.params.id);
  ApiResponse.success(res, inquiry, 'Contact message retrieved');
});

const update = asyncHandler(async (req, res) => {
  const { status, adminNotes } = req.body;
  const updateData = {};
  if (status) updateData.status = status;
  if (adminNotes !== undefined) updateData.adminNotes = adminNotes;

  const updated = await contactService.update(req.params.id, updateData);
  await AuditService.log(req, {
    action: 'UPDATE',
    module: 'contact_inquiries',
    entityId: updated.id,
    summary: `Updated contact inquiry #${updated.id} status to ${updated.status}`,
  });
  ApiResponse.success(res, updated, 'Contact message updated');
});

const remove = asyncHandler(async (req, res) => {
  const result = await contactService.delete(req.params.id);
  await AuditService.log(req, {
    action: 'DELETE',
    module: 'contact_inquiries',
    entityId: req.params.id,
    summary: `Deleted contact inquiry #${req.params.id}`,
  });
  ApiResponse.success(res, result, 'Contact message deleted');
});

module.exports = { create, getAll, getById, update, remove };
