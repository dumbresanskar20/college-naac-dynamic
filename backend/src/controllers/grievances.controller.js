/**
 * grievances.controller.js — Confidential Grievance Submission & Redressal Controller
 *
 * Security rules:
 *   - Public POST only; NO public GET endpoints expose grievance records.
 *   - Attachments are saved to PRIVATE_UPLOAD_DIR and served ONLY via authenticated admin download.
 */
const crypto = require('crypto');
const path = require('path');
const { db } = require('../config/database');
const SqlService = require('../services/sql.service');
const StorageService = require('../services/storage.service');
const AuditService = require('../services/audit.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { TABLES, PAGINATION, GRIEVANCE_STATUSES } = require('../utils/constants');
const { BadRequestError, NotFoundError } = require('../utils/ApiError');

const grievanceService = new SqlService(TABLES.GRIEVANCES);

function generateRefNumber() {
  const yr = new Date().getFullYear();
  const hex = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `GRV-${yr}-${hex}`;
}

const submitGrievance = asyncHandler(async (req, res) => {
  const {
    category, isAnonymous, complainantName, contactEmail, contactPhone,
    departmentId, departmentName, description, consentAccepted,
  } = req.body;

  let resolvedDeptName = departmentName || '';
  if (departmentId && !resolvedDeptName) {
    const dept = await db.get('SELECT name FROM departments WHERE id = ?', [Number(departmentId)]);
    if (dept) resolvedDeptName = dept.name;
  }

  let attachmentPublicId = '';
  if (req.file) {
    const uploaded = await StorageService.uploadFile(req.file, 'grievances', { isPrivate: true });
    attachmentPublicId = uploaded.publicId;
  }

  const anon = isAnonymous === true || isAnonymous === 'true' || isAnonymous === '1';
  const referenceNumber = generateRefNumber();

  const created = await grievanceService.create({
    referenceNumber,
    category,
    isAnonymous: anon,
    complainantName: anon ? 'Anonymous' : (complainantName || ''),
    contactEmail: contactEmail || '',
    contactPhone: contactPhone || '',
    departmentId: departmentId ? Number(departmentId) : null,
    departmentName: resolvedDeptName,
    description,
    attachmentUrl: '', // Never expose private attachments via public URL
    attachmentPublicId,
    consentAccepted: consentAccepted === true || consentAccepted === 'true' || consentAccepted === 'on' || consentAccepted === 1,
    status: 'submitted',
    ipAddress: req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip,
  });

  ApiResponse.created(
    res,
    { id: created.id, referenceNumber: created.referenceNumber },
    `Your grievance has been recorded securely. Reference Number: ${created.referenceNumber}`
  );
});

const getAll = asyncHandler(async (req, res) => {
  const { page, limit, status, category, departmentId, search } = req.query;
  const filters = [];
  if (status && status !== 'all') filters.push({ field: 'status', operator: '==', value: status });
  if (category && category !== 'all') filters.push({ field: 'category', operator: '==', value: category });
  if (departmentId && departmentId !== 'all') filters.push({ field: 'departmentId', operator: '==', value: Number(departmentId) });

  const result = await grievanceService.getAll({
    page: parseInt(page, 10) || 1,
    limit: Math.min(parseInt(limit, 10) || PAGINATION.MAX_LIMIT, PAGINATION.MAX_LIMIT),
    orderBy: 'createdAt',
    order: 'desc',
    filters,
    search,
    searchFields: ['referenceNumber', 'category', 'complainantName', 'departmentName', 'description', 'assignedToName'],
  });

  const formatted = result.data.map((g) => ({
    ...g,
    hasAttachment: Boolean(g.attachmentPublicId),
    attachmentDownloadUrl: g.attachmentPublicId ? `/api/grievances/${g.id}/attachment` : null,
  }));

  ApiResponse.paginated(res, formatted, result.pagination, 'Grievances fetched');
});

const getById = asyncHandler(async (req, res) => {
  const item = await grievanceService.getById(req.params.id);
  ApiResponse.success(res, {
    ...item,
    hasAttachment: Boolean(item.attachmentPublicId),
    attachmentDownloadUrl: item.attachmentPublicId ? `/api/grievances/${item.id}/attachment` : null,
  }, 'Grievance retrieved');
});

const update = asyncHandler(async (req, res) => {
  const { status, assignedToUserId, assignedToName, resolutionNotes } = req.body;
  const updateData = {};

  if (status) {
    if (!GRIEVANCE_STATUSES.includes(status)) {
      throw new BadRequestError(`Invalid grievance status. Allowed: ${GRIEVANCE_STATUSES.join(', ')}`);
    }
    updateData.status = status;
    if (status === 'resolved' || status === 'closed') {
      updateData.resolvedAt = new Date().toISOString().slice(0, 19).replace('T', ' ');
    }
  }

  if (assignedToUserId !== undefined) {
    updateData.assignedToUserId = assignedToUserId ? Number(assignedToUserId) : null;
    if (assignedToUserId && !assignedToName) {
      const user = await db.get('SELECT name FROM users WHERE id = ?', [Number(assignedToUserId)]);
      if (user) updateData.assignedToName = user.name;
    }
  }
  if (assignedToName !== undefined) updateData.assignedToName = assignedToName;
  if (resolutionNotes !== undefined) updateData.resolutionNotes = resolutionNotes;

  const updated = await grievanceService.update(req.params.id, updateData);
  await AuditService.log(req, {
    action: status === 'resolved' ? 'RESOLVE' : 'UPDATE',
    module: 'grievances',
    entityId: updated.id,
    summary: `Updated grievance ${updated.referenceNumber} status to ${updated.status}`,
  });

  ApiResponse.success(res, updated, 'Grievance updated');
});

const downloadAttachment = asyncHandler(async (req, res) => {
  const item = await grievanceService.getById(req.params.id);
  if (!item.attachmentPublicId) {
    throw new NotFoundError('Grievance attachment');
  }

  const fullPath = StorageService.resolveLocalFilePath(item.attachmentPublicId);
  if (!fullPath) {
    throw new NotFoundError('Grievance attachment file');
  }

  const fileName = path.basename(fullPath);
  res.download(fullPath, fileName);
});

const remove = asyncHandler(async (req, res) => {
  const item = await grievanceService.getById(req.params.id);
  if (item.attachmentPublicId) {
    await StorageService.deleteFile(item.attachmentPublicId);
  }
  const result = await grievanceService.delete(req.params.id);
  await AuditService.log(req, {
    action: 'DELETE',
    module: 'grievances',
    entityId: req.params.id,
    summary: `Deleted grievance #${req.params.id} (${item.referenceNumber})`,
  });
  ApiResponse.success(res, result, 'Grievance deleted');
});

module.exports = {
  submitGrievance,
  getAll,
  getById,
  update,
  downloadAttachment,
  remove,
};
