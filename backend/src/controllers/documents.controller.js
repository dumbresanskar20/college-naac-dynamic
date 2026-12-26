/**
 * documents.controller.js — Centralized Document Management with Versioning, Stable Links & Visibility Control
 *
 * Security rules:
 *   - Public endpoints return ONLY published documents with visibility = 'public'.
 *   - Private documents are stored outside static web directories (private_uploads/) and never exposed publicly.
 *   - Replacing a file increments version_number and preserves previous versions in document_versions.
 */
const crypto = require('crypto');
const path = require('path');
const { db } = require('../config/database');
const { createCrudController, slugify } = require('../services/crudFactory');
const SqlService = require('../services/sql.service');
const { rowToCamel } = require('../services/sql.service');
const StorageService = require('../services/storage.service');
const AuditService = require('../services/audit.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { TABLES, PAGINATION } = require('../utils/constants');
const { BadRequestError, NotFoundError } = require('../utils/ApiError');

const docService = new SqlService(TABLES.DOCUMENTS);

const categories = createCrudController({
  table: TABLES.DOCUMENT_CATEGORIES,
  moduleName: 'document_categories',
  label: 'Document Category',
  defaultOrderBy: 'orderNum',
  defaultOrder: 'asc',
  slugSource: 'name',
  searchFields: ['name', 'slug', 'description'],
  allowedFields: ['name', 'slug', 'description', 'orderNum', 'isActive'],
  intFields: ['orderNum'],
  booleanFields: ['isActive'],
});

function generateDocumentKey(title) {
  const base = slugify(title).slice(0, 40) || 'doc';
  const suffix = crypto.randomBytes(4).toString('hex');
  return `${base}-${suffix}`;
}

function formatDocument(row, isPublic = false) {
  const item = typeof row.documentKey !== 'undefined' ? row : rowToCamel(row);
  const stableUrl = `/api/documents/file/${item.documentKey}`;
  if (isPublic) {
    return {
      id: item.id,
      documentKey: item.documentKey,
      title: item.title,
      description: item.description,
      categoryId: item.categoryId,
      categorySlug: item.categorySlug,
      academicYear: item.academicYear,
      departmentId: item.departmentId,
      departmentName: item.departmentName,
      cycleId: item.cycleId,
      criterionId: item.criterionId,
      metricId: item.metricId,
      fileName: item.fileName,
      mimeType: item.mimeType,
      fileSize: item.fileSize,
      versionNumber: item.versionNumber,
      publicationStatus: item.publicationStatus,
      visibility: item.visibility,
      downloadUrl: stableUrl,
      previewUrl: stableUrl,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }
  return {
    ...item,
    downloadUrl: `/api/documents/${item.id}/download`,
    publicUrl: item.visibility === 'public' && item.publicationStatus === 'published' ? stableUrl : null,
  };
}

/**
 * GET /api/documents — Public: List published, publicly visible documents
 */
const listPublic = asyncHandler(async (req, res) => {
  const { categorySlug, academicYear, departmentId, cycleId, criterionId, metricId, search } = req.query;
  const where = ["d.is_active = 1", "d.visibility = 'public'", "d.publication_status = 'published'"];
  const params = [];

  if (categorySlug && categorySlug !== 'all') {
    where.push('d.category_slug = ?');
    params.push(categorySlug);
  }
  if (academicYear && academicYear !== 'all') {
    where.push('d.academic_year = ?');
    params.push(academicYear);
  }
  if (departmentId && departmentId !== 'all') {
    where.push('d.department_id = ?');
    params.push(Number(departmentId));
  }
  if (cycleId && cycleId !== 'all') {
    where.push('d.cycle_id = ?');
    params.push(Number(cycleId));
  }
  if (criterionId && criterionId !== 'all') {
    where.push('d.criterion_id = ?');
    params.push(Number(criterionId));
  }
  if (metricId && metricId !== 'all') {
    where.push('d.metric_id = ?');
    params.push(Number(metricId));
  }
  if (search) {
    where.push('(d.title LIKE ? OR d.description LIKE ? OR d.file_name LIKE ? OR d.academic_year LIKE ?)');
    const q = `%${search.trim()}%`;
    params.push(q, q, q, q);
  }

  const rows = await db.all(
    `SELECT d.*, dept.name AS department_name
     FROM documents d
     LEFT JOIN departments dept ON dept.id = d.department_id
     WHERE ${where.join(' AND ')}
     ORDER BY d.academic_year DESC, d.created_at DESC`,
    params
  );

  ApiResponse.success(res, rows.map((r) => formatDocument(r, true)), 'Published documents fetched');
});

/**
 * GET /api/documents/all — Admin: All documents with filters & pagination
 */
const getAllAdmin = asyncHandler(async (req, res) => {
  const {
    page = 1, limit = PAGINATION.MAX_LIMIT,
    categorySlug, academicYear, departmentId, cycleId, criterionId, metricId,
    visibility, publicationStatus, search,
  } = req.query;

  const p = Math.max(1, parseInt(page, 10) || 1);
  const lim = Math.min(parseInt(limit, 10) || PAGINATION.MAX_LIMIT, PAGINATION.MAX_LIMIT);
  const offset = (p - 1) * lim;

  const where = ['1 = 1'];
  const params = [];

  if (categorySlug && categorySlug !== 'all') { where.push('d.category_slug = ?'); params.push(categorySlug); }
  if (academicYear && academicYear !== 'all') { where.push('d.academic_year = ?'); params.push(academicYear); }
  if (departmentId && departmentId !== 'all') { where.push('d.department_id = ?'); params.push(Number(departmentId)); }
  if (cycleId && cycleId !== 'all') { where.push('d.cycle_id = ?'); params.push(Number(cycleId)); }
  if (criterionId && criterionId !== 'all') { where.push('d.criterion_id = ?'); params.push(Number(criterionId)); }
  if (metricId && metricId !== 'all') { where.push('d.metric_id = ?'); params.push(Number(metricId)); }
  if (visibility && visibility !== 'all') { where.push('d.visibility = ?'); params.push(visibility); }
  if (publicationStatus && publicationStatus !== 'all') { where.push('d.publication_status = ?'); params.push(publicationStatus); }
  if (search) {
    where.push('(d.title LIKE ? OR d.description LIKE ? OR d.file_name LIKE ? OR d.document_key LIKE ?)');
    const q = `%${search.trim()}%`;
    params.push(q, q, q, q);
  }

  const countRow = await db.get(`SELECT COUNT(*) AS total FROM documents d WHERE ${where.join(' AND ')}`, params);
  const total = Number(countRow?.total || 0);
  const totalPages = Math.ceil(total / lim) || 1;

  const rows = await db.all(
    `SELECT d.*, dept.name AS department_name
     FROM documents d
     LEFT JOIN departments dept ON dept.id = d.department_id
     WHERE ${where.join(' AND ')}
     ORDER BY d.created_at DESC
     LIMIT ${lim} OFFSET ${offset}`,
    params
  );

  ApiResponse.paginated(
    res,
    rows.map((r) => formatDocument(r, false)),
    { page: p, limit: lim, total, totalPages, hasNext: p < totalPages, hasPrev: p > 1 },
    'All documents fetched'
  );
});

/**
 * GET /api/documents/:id — Admin: Single document with version history
 */
const getByIdAdmin = asyncHandler(async (req, res) => {
  const doc = await docService.getById(req.params.id);
  const versions = await db.all(
    'SELECT * FROM document_versions WHERE document_id = ? ORDER BY version_number DESC',
    [doc.id]
  );
  ApiResponse.success(res, {
    ...formatDocument(doc, false),
    versions: versions.map(rowToCamel),
  }, 'Document retrieved');
});

/**
 * POST /api/documents — Admin: Upload single document
 */
const createDocument = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new BadRequestError('Please upload a document file (PDF, Word, Excel, CSV, or Image).');
  }

  const {
    title, description, categoryId, categorySlug, academicYear,
    departmentId, cycleId, criterionId, metricId,
    visibility = 'public', publicationStatus = 'published', isActive = true,
  } = req.body;

  const isPrivate = visibility === 'private' || publicationStatus !== 'published';
  const uploaded = await StorageService.uploadFile(req.file, 'documents', { isPrivate });
  const documentKey = generateDocumentKey(title || req.file.originalname);

  let resolvedCatSlug = categorySlug || 'general';
  if (categoryId && !categorySlug) {
    const cat = await db.get('SELECT slug FROM document_categories WHERE id = ?', [Number(categoryId)]);
    if (cat) resolvedCatSlug = cat.slug;
  }

  const created = await docService.create({
    documentKey,
    title: title || req.file.originalname,
    description: description || '',
    categoryId: categoryId ? Number(categoryId) : null,
    categorySlug: resolvedCatSlug,
    academicYear: academicYear || '',
    departmentId: departmentId ? Number(departmentId) : null,
    cycleId: cycleId ? Number(cycleId) : null,
    criterionId: criterionId ? Number(criterionId) : null,
    metricId: metricId ? Number(metricId) : null,
    fileUrl: uploaded.url || `/api/documents/file/${documentKey}`,
    cloudinaryPublicId: uploaded.publicId,
    fileName: uploaded.fileName,
    mimeType: uploaded.contentType,
    fileSize: uploaded.size,
    versionNumber: 1,
    visibility,
    publicationStatus,
    uploadedBy: req.user?.id || null,
    isActive: isActive !== false && isActive !== 'false',
  });

  await db.run(
    `INSERT INTO document_versions
      (document_id, version_number, file_url, cloudinary_public_id, file_name, mime_type, file_size, change_notes, uploaded_by)
     VALUES (?, 1, ?, ?, ?, ?, ?, ?, ?)`,
    [
      created.id,
      created.fileUrl,
      created.cloudinaryPublicId,
      created.fileName,
      created.mimeType,
      created.fileSize,
      'Initial upload',
      req.user?.id || null,
    ]
  );

  await AuditService.log(req, {
    action: 'CREATE',
    module: 'documents',
    entityId: created.id,
    summary: `Uploaded document "${created.title}" (${created.visibility}/${created.publicationStatus})`,
  });

  ApiResponse.created(res, formatDocument(created, false), 'Document uploaded successfully');
});

/**
 * POST /api/documents/batch — Admin: Upload multiple documents at once
 */
const createMultipleDocuments = asyncHandler(async (req, res) => {
  const files = Array.isArray(req.files) ? req.files : [];
  if (files.length === 0) {
    throw new BadRequestError('Please select at least one file to upload.');
  }

  const {
    titlePrefix, description, categoryId, categorySlug, academicYear,
    departmentId, cycleId, criterionId, metricId,
    visibility = 'public', publicationStatus = 'published',
  } = req.body;

  const isPrivate = visibility === 'private' || publicationStatus !== 'published';
  const createdItems = [];

  for (const file of files) {
    const uploaded = await StorageService.uploadFile(file, 'documents', { isPrivate });
    const cleanName = path.basename(file.originalname, path.extname(file.originalname)).replace(/[-_]+/g, ' ');
    const title = titlePrefix ? `${titlePrefix} — ${cleanName}` : cleanName;
    const documentKey = generateDocumentKey(title);

    const created = await docService.create({
      documentKey,
      title,
      description: description || '',
      categoryId: categoryId ? Number(categoryId) : null,
      categorySlug: categorySlug || 'general',
      academicYear: academicYear || '',
      departmentId: departmentId ? Number(departmentId) : null,
      cycleId: cycleId ? Number(cycleId) : null,
      criterionId: criterionId ? Number(criterionId) : null,
      metricId: metricId ? Number(metricId) : null,
      fileUrl: uploaded.url || `/api/documents/file/${documentKey}`,
      cloudinaryPublicId: uploaded.publicId,
      fileName: uploaded.fileName,
      mimeType: uploaded.contentType,
      fileSize: uploaded.size,
      versionNumber: 1,
      visibility,
      publicationStatus,
      uploadedBy: req.user?.id || null,
      isActive: true,
    });

    await db.run(
      `INSERT INTO document_versions
        (document_id, version_number, file_url, cloudinary_public_id, file_name, mime_type, file_size, change_notes, uploaded_by)
       VALUES (?, 1, ?, ?, ?, ?, ?, 'Batch upload', ?)`,
      [created.id, created.fileUrl, created.cloudinaryPublicId, created.fileName, created.mimeType, created.fileSize, req.user?.id || null]
    );
    createdItems.push(formatDocument(created, false));
  }

  await AuditService.log(req, {
    action: 'CREATE',
    module: 'documents',
    summary: `Batch uploaded ${createdItems.length} document(s)`,
  });

  ApiResponse.created(res, createdItems, `${createdItems.length} document(s) uploaded successfully`);
});

/**
 * PUT /api/documents/:id — Admin: Update metadata, visibility, or replace file (preserving version history)
 */
const updateDocument = asyncHandler(async (req, res) => {
  const existing = await docService.getById(req.params.id);
  const {
    title, description, categoryId, categorySlug, academicYear,
    departmentId, cycleId, criterionId, metricId,
    visibility, publicationStatus, changeNotes, isActive,
  } = req.body;

  const nextVisibility = visibility || existing.visibility;
  const nextPubStatus = publicationStatus || existing.publicationStatus;
  const shouldBePrivate = nextVisibility === 'private' || nextPubStatus !== 'published';

  const updateData = {};
  if (title !== undefined) updateData.title = title;
  if (description !== undefined) updateData.description = description;
  if (categoryId !== undefined) updateData.categoryId = categoryId ? Number(categoryId) : null;
  if (categorySlug !== undefined) updateData.categorySlug = categorySlug;
  if (academicYear !== undefined) updateData.academicYear = academicYear;
  if (departmentId !== undefined) updateData.departmentId = departmentId ? Number(departmentId) : null;
  if (cycleId !== undefined) updateData.cycleId = cycleId ? Number(cycleId) : null;
  if (criterionId !== undefined) updateData.criterionId = criterionId ? Number(criterionId) : null;
  if (metricId !== undefined) updateData.metricId = metricId ? Number(metricId) : null;
  if (visibility !== undefined) updateData.visibility = visibility;
  if (publicationStatus !== undefined) updateData.publicationStatus = publicationStatus;
  if (isActive !== undefined) updateData.isActive = isActive !== false && isActive !== 'false';

  if (req.file) {
    // Preserve previous version in document_versions (do NOT delete old asset!)
    const uploaded = await StorageService.uploadFile(req.file, 'documents', { isPrivate: shouldBePrivate });
    const nextVersion = (existing.versionNumber || 1) + 1;

    updateData.versionNumber = nextVersion;
    updateData.fileUrl = uploaded.url || `/api/documents/file/${existing.documentKey}`;
    updateData.cloudinaryPublicId = uploaded.publicId;
    updateData.fileName = uploaded.fileName;
    updateData.mimeType = uploaded.contentType;
    updateData.fileSize = uploaded.size;

    await db.run(
      `INSERT INTO document_versions
        (document_id, version_number, file_url, cloudinary_public_id, file_name, mime_type, file_size, change_notes, uploaded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        existing.id,
        nextVersion,
        updateData.fileUrl,
        updateData.cloudinaryPublicId,
        updateData.fileName,
        updateData.mimeType,
        updateData.fileSize,
        changeNotes || `Replaced with version ${nextVersion}`,
        req.user?.id || null,
      ]
    );
  } else if (visibility !== undefined || publicationStatus !== undefined) {
    const relocated = await StorageService.relocateVisibility(
      existing.cloudinaryPublicId,
      existing.fileUrl,
      shouldBePrivate
    );
    updateData.cloudinaryPublicId = relocated.publicId;
    updateData.fileUrl = relocated.fileUrl || `/api/documents/file/${existing.documentKey}`;
  }

  const updated = await docService.update(req.params.id, updateData);
  await AuditService.log(req, {
    action: req.file ? 'REPLACE_VERSION' : 'UPDATE',
    module: 'documents',
    entityId: updated.id,
    summary: `Updated document "${updated.title}" (v${updated.versionNumber}, ${updated.visibility}/${updated.publicationStatus})`,
  });

  ApiResponse.success(res, formatDocument(updated, false), 'Document updated successfully');
});

/**
 * Helper to stream or redirect a document file safely
 */
function serveDocumentFile(res, publicId, fileUrl, fileName, inline = true) {
  if (publicId && (publicId.startsWith('local:') || publicId.startsWith('private:'))) {
    const fullPath = StorageService.resolveLocalFilePath(publicId);
    if (inline) {
      res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(fileName || path.basename(fullPath))}"`);
      return res.sendFile(fullPath);
    }
    return res.download(fullPath, fileName || path.basename(fullPath));
  }
  if (fileUrl && fileUrl.startsWith('https://')) {
    return res.redirect(302, fileUrl);
  }
  throw new NotFoundError('Document file');
}

/**
 * GET /api/documents/file/:documentKey — Stable public link for published public documents ONLY
 */
const downloadByKeyPublic = asyncHandler(async (req, res) => {
  const doc = await docService.findOneBy('documentKey', req.params.documentKey);
  if (!doc || !doc.isActive || doc.visibility !== 'public' || doc.publicationStatus !== 'published') {
    throw new NotFoundError('Published public document');
  }
  const inline = req.query.download !== '1';
  return serveDocumentFile(res, doc.cloudinaryPublicId, doc.fileUrl, doc.fileName, inline);
});

/**
 * GET /api/documents/:id/download — Admin download (serves public or private files)
 */
const downloadAdmin = asyncHandler(async (req, res) => {
  const doc = await docService.getById(req.params.id);
  const inline = req.query.download !== '1';
  return serveDocumentFile(res, doc.cloudinaryPublicId, doc.fileUrl, doc.fileName, inline);
});

/**
 * GET /api/documents/:id/versions/:versionId/download — Admin historical version download
 */
const downloadVersionAdmin = asyncHandler(async (req, res) => {
  const ver = await db.get(
    'SELECT * FROM document_versions WHERE id = ? AND document_id = ? LIMIT 1',
    [Number(req.params.versionId), Number(req.params.id)]
  );
  if (!ver) throw new NotFoundError('Document version');
  return serveDocumentFile(res, ver.cloudinary_public_id, ver.file_url, ver.file_name, false);
});

const removeDocument = asyncHandler(async (req, res) => {
  const doc = await docService.getById(req.params.id);
  const versions = await db.all('SELECT cloudinary_public_id FROM document_versions WHERE document_id = ?', [doc.id]);
  const ids = new Set([doc.cloudinaryPublicId, ...versions.map((v) => v.cloudinary_public_id)].filter(Boolean));
  await Promise.all([...ids].map((pid) => StorageService.deleteFile(pid)));

  const result = await docService.delete(req.params.id);
  await AuditService.log(req, {
    action: 'DELETE',
    module: 'documents',
    entityId: req.params.id,
    summary: `Deleted document "${doc.title}"`,
  });
  ApiResponse.success(res, result, 'Document deleted');
});

module.exports = {
  categories,
  listPublic,
  getAllAdmin,
  getByIdAdmin,
  createDocument,
  createMultipleDocuments,
  updateDocument,
  downloadByKeyPublic,
  downloadAdmin,
  downloadVersionAdmin,
  removeDocument,
};
