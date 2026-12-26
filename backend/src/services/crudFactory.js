/**
 * crudFactory.js — Reusable CRUD Controller Factory for MySQL SqlService
 *
 * Eliminates boilerplate duplication while enforcing:
 *   - Explicit field whitelisting (mass-assignment protection)
 *   - Public vs Admin filtering & confidential field stripping
 *   - Single, multi-field, and multi-photo StorageService integration + cleanup
 *   - Search, filtering, sorting, and pagination
 *   - Automatic administrative AuditService logging
 */
const SqlService = require('./sql.service');
const StorageService = require('./storage.service');
const AuditService = require('./audit.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { PAGINATION } = require('../utils/constants');
const { NotFoundError } = require('../utils/ApiError');

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .substring(0, 120);
}

function getUploadedFileByName(req, inputName) {
  if (req.file && (!inputName || req.file.fieldname === inputName)) {
    return req.file;
  }
  if (req.files && !Array.isArray(req.files) && Array.isArray(req.files[inputName])) {
    return req.files[inputName][0] || null;
  }
  return null;
}

function getUploadedFilesByName(req, inputName) {
  if (Array.isArray(req.files)) {
    return req.files;
  }
  if (req.files && !Array.isArray(req.files) && Array.isArray(req.files[inputName])) {
    return req.files[inputName];
  }
  if (req.file && (!inputName || req.file.fieldname === inputName)) {
    return [req.file];
  }
  return [];
}

function parseJsonSafe(raw, fallback = []) {
  if (!raw) return fallback;
  if (typeof raw !== 'string') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function pickWhitelistedFields(body, config) {
  const payload = {};
  const allowed = config.allowedFields || [];
  const intSet = new Set(config.intFields || []);
  const boolSet = new Set(config.booleanFields || []);
  const aliasMap = config.fieldAliases || {};

  for (const [aliasKey, targetKey] of Object.entries(aliasMap)) {
    if (body[aliasKey] !== undefined && body[targetKey] === undefined) {
      body[targetKey] = body[aliasKey];
    }
  }

  for (const field of allowed) {
    if (body[field] === undefined) continue;
    let val = body[field];

    if (boolSet.has(field)) {
      val = val === true || val === 'true' || val === 1 || val === '1';
    } else if (intSet.has(field)) {
      if (val === '' || val === null) {
        val = null;
      } else {
        const parsed = parseInt(val, 10);
        val = Number.isNaN(parsed) ? 0 : parsed;
      }
    } else if (typeof val === 'string') {
      val = val.trim();
      if (val === '' && config.nullableFields?.includes(field)) {
        val = null;
      }
    }
    payload[field] = val;
  }
  return payload;
}

function formatRecord(item, config, isPublic = false) {
  if (!item) return item;
  const formatted = { ...item };

  if (formatted.imagesJson !== undefined) {
    formatted.images = parseJsonSafe(formatted.imagesJson, []);
  }
  if (formatted.externalLinksJson !== undefined) {
    formatted.externalLinks = parseJsonSafe(formatted.externalLinksJson, []);
  }
  if (formatted.supportingDocsJson !== undefined) {
    formatted.supportingDocs = parseJsonSafe(formatted.supportingDocsJson, []);
  }
  if (formatted.aggregateMetricsJson !== undefined) {
    formatted.aggregateMetrics = parseJsonSafe(formatted.aggregateMetricsJson, null);
  }
  if (formatted.ratingsJson !== undefined) {
    formatted.ratings = parseJsonSafe(formatted.ratingsJson, {});
  }

  if (isPublic && Array.isArray(config.stripPublicFields)) {
    for (const f of config.stripPublicFields) {
      delete formatted[f];
    }
  }

  if (typeof config.afterFormat === 'function') {
    return config.afterFormat(formatted, isPublic);
  }
  return formatted;
}

function createCrudController(config) {
  const service = new SqlService(config.table);
  const label = config.label || config.moduleName;

  function buildFilters(req, isPublic) {
    const filters = [];
    if (Array.isArray(config.fixedFilters)) {
      filters.push(...config.fixedFilters);
    }

    if (isPublic) {
      if (config.hasIsActive !== false) {
        filters.push({ field: 'isActive', operator: '==', value: true });
      }
      if (config.publishedField) {
        filters.push({
          field: config.publishedField,
          operator: '==',
          value: config.publishedValue !== undefined ? config.publishedValue : true,
        });
      }
      if (config.visibilityField) {
        filters.push({ field: config.visibilityField, operator: '==', value: 'public' });
      }
      if (config.publicStatusField) {
        filters.push({ field: config.publicStatusField, operator: '==', value: config.publicStatusValue || 'published' });
      }
    }

    if (Array.isArray(config.queryFilters)) {
      for (const qf of config.queryFilters) {
        const paramName = typeof qf === 'string' ? qf : qf.param;
        const fieldName = typeof qf === 'string' ? qf : (qf.field || qf.param);
        const op = typeof qf === 'string' ? '==' : (qf.operator || '==');
        const val = req.query[paramName];
        if (val !== undefined && val !== '' && val !== 'all') {
          filters.push({ field: fieldName, operator: op, value: val });
        }
      }
    }
    return filters;
  }

  const list = asyncHandler(async (req, res) => {
    const filters = buildFilters(req, true);
    const maxResults = req.query.limit
      ? Math.min(parseInt(req.query.limit, 10) || 100, 500)
      : (config.publicMaxResults ?? 200);

    const items = await service.list({
      orderBy: req.query.orderBy || config.defaultOrderBy || 'createdAt',
      order: req.query.order || config.defaultOrder || 'desc',
      maxResults,
      filters,
      search: req.query.search,
      searchFields: config.searchFields || ['title', 'name'],
    });

    const formatted = items.map((item) => formatRecord(item, config, true));
    ApiResponse.success(res, formatted, `${label} fetched`);
  });

  const getAll = asyncHandler(async (req, res) => {
    const { page, limit, orderBy, order, search } = req.query;
    const filters = buildFilters(req, false);

    if (req.query.isActive !== undefined && req.query.isActive !== '') {
      filters.push({
        field: 'isActive',
        operator: '==',
        value: req.query.isActive === 'true' || req.query.isActive === '1',
      });
    }

    const result = await service.getAll({
      page: parseInt(page, 10) || 1,
      limit: Math.min(parseInt(limit, 10) || PAGINATION.MAX_LIMIT, PAGINATION.MAX_LIMIT),
      orderBy: orderBy || config.defaultOrderBy || 'createdAt',
      order: order || config.defaultOrder || 'desc',
      filters,
      search,
      searchFields: config.searchFields || ['title', 'name'],
    });

    const formatted = result.data.map((item) => formatRecord(item, config, false));
    ApiResponse.paginated(res, formatted, result.pagination, `All ${label} fetched`);
  });

  const getById = asyncHandler(async (req, res) => {
    const item = await service.getById(req.params.id);
    if (Array.isArray(config.fixedFilters)) {
      for (const ff of config.fixedFilters) {
        if (item[ff.field] !== ff.value) {
          throw new NotFoundError(label);
        }
      }
    }
    const isPublicReq = !req.user;
    if (isPublicReq) {
      if (config.hasIsActive !== false && item.isActive === false) throw new NotFoundError(label);
      if (config.publishedField && item[config.publishedField] !== (config.publishedValue ?? true)) {
        throw new NotFoundError(label);
      }
      if (config.visibilityField && item[config.visibilityField] === 'private') {
        throw new NotFoundError(label);
      }
      if (config.publicStatusField && item[config.publicStatusField] !== (config.publicStatusValue || 'published')) {
        throw new NotFoundError(label);
      }
    }
    ApiResponse.success(res, formatRecord(item, config, isPublicReq), `${label} retrieved`);
  });

  async function processFileUploads(req, data, existing = null) {
    const isPrivate = Boolean(
      config.isPrivateStorage ||
      data.visibility === 'private' ||
      (existing && data.visibility === undefined && existing.visibility === 'private')
    );

    if (config.singleImage) {
      const f = getUploadedFileByName(req, config.singleImage.inputName || 'image');
      if (f) {
        if (existing && existing[config.singleImage.publicIdField]) {
          await StorageService.deleteFile(existing[config.singleImage.publicIdField]);
        }
        const uploaded = await StorageService.uploadFile(f, config.singleImage.folder || config.moduleName, { isPrivate });
        data[config.singleImage.urlField || 'imageUrl'] = uploaded.url;
        data[config.singleImage.publicIdField || 'cloudinaryPublicId'] = uploaded.publicId;
      }
    }

    if (config.singleFile) {
      const f = getUploadedFileByName(req, config.singleFile.inputName || 'file');
      if (f) {
        if (existing && existing[config.singleFile.publicIdField]) {
          await StorageService.deleteFile(existing[config.singleFile.publicIdField]);
        }
        const uploaded = await StorageService.uploadFile(f, config.singleFile.folder || config.moduleName, { isPrivate });
        data[config.singleFile.urlField || 'fileUrl'] = uploaded.url;
        data[config.singleFile.publicIdField || 'cloudinaryPublicId'] = uploaded.publicId;
        if (config.singleFile.sizeField) {
          data[config.singleFile.sizeField] = uploaded.size;
        }
      }
    }

    if (config.multiImages) {
      const files = getUploadedFilesByName(req, config.multiImages.inputName || 'images');
      if (files.length > 0) {
        if (existing && existing[config.multiImages.jsonField || 'imagesJson']) {
          const oldPhotos = parseJsonSafe(existing[config.multiImages.jsonField || 'imagesJson'], []);
          if (Array.isArray(oldPhotos)) {
            await Promise.all(oldPhotos.filter((p) => p.publicId).map((p) => StorageService.deleteFile(p.publicId)));
          }
        }
        const uploaded = await StorageService.uploadMultiple(files, config.multiImages.folder || config.moduleName, { isPrivate });
        data[config.multiImages.urlField || 'imageUrl'] = uploaded[0].url;
        if (config.multiImages.publicIdField) {
          data[config.multiImages.publicIdField] = uploaded[0].publicId;
        }
        data[config.multiImages.jsonField || 'imagesJson'] = JSON.stringify(
          uploaded.map((u) => ({ url: u.url, publicId: u.publicId, fileName: u.fileName }))
        );
      }
    }

    if (Array.isArray(config.extraFileFields)) {
      for (const ef of config.extraFileFields) {
        const f = getUploadedFileByName(req, ef.inputName);
        if (f) {
          if (existing && existing[ef.publicIdField]) {
            await StorageService.deleteFile(existing[ef.publicIdField]);
          }
          const uploaded = await StorageService.uploadFile(f, ef.folder || config.moduleName, { isPrivate });
          data[ef.urlField] = uploaded.url;
          if (ef.publicIdField) data[ef.publicIdField] = uploaded.publicId;
        }
      }
    }
  }

  const create = asyncHandler(async (req, res) => {
    const data = pickWhitelistedFields(req.body, config);

    if (Array.isArray(config.fixedFilters)) {
      for (const ff of config.fixedFilters) {
        data[ff.field] = ff.value;
      }
    }

    if (config.slugSource && !data.slug && data[config.slugSource]) {
      data.slug = slugify(data[config.slugSource]);
    }

    if (config.defaults) {
      for (const [k, v] of Object.entries(config.defaults)) {
        if (data[k] === undefined) data[k] = v;
      }
    }

    await processFileUploads(req, data, null);

    if (typeof config.beforeCreate === 'function') {
      await config.beforeCreate(data, req);
    }

    const created = await service.create(data);
    await AuditService.log(req, {
      action: 'CREATE',
      module: config.moduleName,
      entityId: created.id,
      summary: `Created ${label}: ${created.title || created.name || created.fullName || created.companyName || created.id}`,
    });

    ApiResponse.created(res, formatRecord(created, config, false), `${label} created successfully`);
  });

  const update = asyncHandler(async (req, res) => {
    const existing = await service.getById(req.params.id);
    if (Array.isArray(config.fixedFilters)) {
      for (const ff of config.fixedFilters) {
        if (existing[ff.field] !== ff.value) {
          throw new NotFoundError(label);
        }
      }
    }

    const data = pickWhitelistedFields(req.body, config);
    if (config.slugSource && data[config.slugSource] && req.body.slug === undefined && !existing.slug) {
      data.slug = slugify(data[config.slugSource]);
    }

    await processFileUploads(req, data, existing);

    if (typeof config.beforeUpdate === 'function') {
      await config.beforeUpdate(data, existing, req);
    }

    const updated = await service.update(req.params.id, data);
    await AuditService.log(req, {
      action: 'UPDATE',
      module: config.moduleName,
      entityId: updated.id,
      summary: `Updated ${label} #${updated.id}: ${updated.title || updated.name || updated.fullName || updated.companyName || ''}`,
    });

    ApiResponse.success(res, formatRecord(updated, config, false), `${label} updated successfully`);
  });

  const remove = asyncHandler(async (req, res) => {
    const existing = await service.getById(req.params.id);
    if (Array.isArray(config.fixedFilters)) {
      for (const ff of config.fixedFilters) {
        if (existing[ff.field] !== ff.value) {
          throw new NotFoundError(label);
        }
      }
    }

    if (config.singleImage && existing[config.singleImage.publicIdField]) {
      await StorageService.deleteFile(existing[config.singleImage.publicIdField]);
    }
    if (config.singleFile && existing[config.singleFile.publicIdField]) {
      await StorageService.deleteFile(existing[config.singleFile.publicIdField]);
    }
    if (config.multiImages && existing[config.multiImages.jsonField || 'imagesJson']) {
      const photos = parseJsonSafe(existing[config.multiImages.jsonField || 'imagesJson'], []);
      if (Array.isArray(photos)) {
        await Promise.all(photos.filter((p) => p.publicId).map((p) => StorageService.deleteFile(p.publicId)));
      }
    }
    if (Array.isArray(config.extraFileFields)) {
      for (const ef of config.extraFileFields) {
        if (existing[ef.publicIdField]) {
          await StorageService.deleteFile(existing[ef.publicIdField]);
        }
      }
    }

    const result = await service.delete(req.params.id);
    await AuditService.log(req, {
      action: 'DELETE',
      module: config.moduleName,
      entityId: req.params.id,
      summary: `Deleted ${label} #${req.params.id}`,
    });

    ApiResponse.success(res, result, `${label} deleted successfully`);
  });

  return {
    service,
    list,
    getAll,
    getById,
    create,
    update,
    remove,
  };
}

module.exports = {
  createCrudController,
  slugify,
  parseJsonSafe,
  formatRecord,
};
