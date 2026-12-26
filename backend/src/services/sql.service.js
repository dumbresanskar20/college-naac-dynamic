/**
 * sql.service.js — Generic SQL Repository Service for MySQL
 *
 * Features:
 *   - Auto camelCase <-> snake_case translation
 *   - Safe whitelisted ORDER BY columns
 *   - Multi-column search, flexible filters (=, !=, >=, <=, LIKE, IN, IS_NULL, IS_NOT_NULL)
 *   - Pagination and aggregate counting
 */
const { db } = require('../config/database');
const { NotFoundError } = require('../utils/ApiError');
const { PAGINATION } = require('../utils/constants');
const logger = require('../utils/logger');

function toSnakeCase(str) {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

function toCamelCase(str) {
  return str.replace(/_([a-z0-9])/g, (_, letter) => letter.toUpperCase());
}

function formatDbDate(d = new Date()) {
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

const ALLOWED_SORT_COLUMNS = new Set([
  'id', 'created_at', 'updated_at', 'order_num', 'display_order', 'rank_num',
  'academic_year', 'event_date', 'activity_date', 'meeting_date', 'publication_year',
  'publication_date', 'filing_date', 'grant_date', 'signing_date', 'start_date', 'end_date',
  'audit_date', 'accreditation_date', 'title', 'name', 'full_name', 'student_name',
  'company_name', 'organization_name', 'text', 'code', 'slug', 'metric_number',
  'criterion_number', 'semester_number', 'cycle_number', 'category', 'percentage',
  'designation', 'type', 'doc_type', 'report_type', 'status', 'publication_status',
  'department_name', 'programme_type', 'version_number', 'overall_rating',
]);

function safeColumnName(raw) {
  const cleaned = toSnakeCase(String(raw || '').replace(/[^a-zA-Z0-9_]/g, ''));
  return cleaned;
}

function safeOrderByColumn(raw) {
  const snake = toSnakeCase(raw || 'createdAt');
  return ALLOWED_SORT_COLUMNS.has(snake) ? snake : 'created_at';
}

function rowToCamel(row) {
  if (!row) return null;
  const converted = {};
  for (const [key, val] of Object.entries(row)) {
    const camelKey = toCamelCase(key);
    if ((camelKey.startsWith('is') || camelKey === 'consentAccepted') && (val === 0 || val === 1)) {
      converted[camelKey] = val === 1;
    } else {
      converted[camelKey] = val;
    }
  }
  return converted;
}

function buildWhereClause(options = {}) {
  const whereClauses = [];
  const params = [];

  if (Array.isArray(options.filters)) {
    for (const filter of options.filters) {
      if (!filter || !filter.field) continue;
      const col = safeColumnName(filter.field);
      if (!col) continue;
      let val = filter.value;
      if (typeof val === 'boolean') val = val ? 1 : 0;

      if (filter.operator === '==' || filter.operator === '=') {
        whereClauses.push(`\`${col}\` = ?`);
        params.push(val);
      } else if (filter.operator === '!=' || filter.operator === '<>') {
        whereClauses.push(`\`${col}\` != ?`);
        params.push(val);
      } else if (filter.operator === '>=' || filter.operator === '<=') {
        whereClauses.push(`\`${col}\` ${filter.operator} ?`);
        params.push(val);
      } else if (filter.operator === 'LIKE') {
        whereClauses.push(`\`${col}\` LIKE ?`);
        params.push(`%${val}%`);
      } else if (filter.operator === 'IN' && Array.isArray(val) && val.length > 0) {
        whereClauses.push(`\`${col}\` IN (${val.map(() => '?').join(', ')})`);
        params.push(...val);
      } else if (filter.operator === 'IS_NULL') {
        whereClauses.push(`\`${col}\` IS NULL`);
      } else if (filter.operator === 'IS_NOT_NULL') {
        whereClauses.push(`\`${col}\` IS NOT NULL`);
      }
    }
  }

  if (options.search && Array.isArray(options.searchFields) && options.searchFields.length > 0) {
    const term = `%${String(options.search).trim()}%`;
    const orParts = [];
    for (const f of options.searchFields) {
      const col = safeColumnName(f);
      if (col) {
        orParts.push(`\`${col}\` LIKE ?`);
        params.push(term);
      }
    }
    if (orParts.length > 0) {
      whereClauses.push(`(${orParts.join(' OR ')})`);
    }
  }

  return {
    whereSql: whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '',
    params,
  };
}

class SqlService {
  constructor(tableName) {
    this.tableName = tableName;
  }

  async create(data) {
    const timestamp = formatDbDate();
    const prepared = { ...data };

    if (prepared.id === null || prepared.id === undefined) {
      delete prepared.id;
    }

    if (typeof prepared.createdAt === 'string' && prepared.createdAt.includes('T')) {
      prepared.createdAt = formatDbDate(new Date(prepared.createdAt));
    }
    if (typeof prepared.updatedAt === 'string' && prepared.updatedAt.includes('T')) {
      prepared.updatedAt = formatDbDate(new Date(prepared.updatedAt));
    }

    for (const [k, v] of Object.entries(prepared)) {
      if (typeof v === 'boolean' || v === 'true' || v === 'false') {
        prepared[k] = (v === true || v === 'true') ? 1 : 0;
      }
    }

    const columns = [];
    const placeholders = [];
    const values = [];

    for (const [k, v] of Object.entries(prepared)) {
      if (v !== undefined) {
        columns.push(`\`${safeColumnName(k)}\``);
        placeholders.push('?');
        values.push(v);
      }
    }

    if (!prepared.createdAt && !prepared.created_at) {
      columns.push('`created_at`');
      placeholders.push('?');
      values.push(timestamp);
    }

    const sql = `INSERT INTO \`${this.tableName}\` (${columns.join(', ')}) VALUES (${placeholders.join(', ')})`;
    const result = await db.run(sql, values);

    logger.debug(`[MySQL] Inserted into '${this.tableName}' id: ${result.lastID}`);
    return this.getById(result.lastID);
  }

  async getById(id) {
    const row = await db.get(`SELECT * FROM \`${this.tableName}\` WHERE \`id\` = ?`, [id]);
    if (!row) {
      throw new NotFoundError(`${this.tableName} item with ID ${id}`);
    }
    return rowToCamel(row);
  }

  async findOneBy(field, value) {
    const col = safeColumnName(field);
    const row = await db.get(`SELECT * FROM \`${this.tableName}\` WHERE \`${col}\` = ? LIMIT 1`, [value]);
    return row ? rowToCamel(row) : null;
  }

  async count(options = {}) {
    const { whereSql, params } = buildWhereClause(options);
    const row = await db.get(`SELECT COUNT(*) AS total FROM \`${this.tableName}\` ${whereSql}`, params);
    return row ? Number(row.total) : 0;
  }

  async getAll(options = {}) {
    const page = Math.max(1, parseInt(options.page, 10) || PAGINATION.DEFAULT_PAGE);
    const limit = Math.min(
      Math.max(1, parseInt(options.limit, 10) || PAGINATION.DEFAULT_LIMIT),
      PAGINATION.MAX_LIMIT
    );
    const offset = (page - 1) * limit;

    const orderByCol = safeOrderByColumn(options.orderBy || 'createdAt');
    const orderDir = (options.order || 'desc').toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const { whereSql, params } = buildWhereClause(options);

    const countRow = await db.get(`SELECT COUNT(*) AS total FROM \`${this.tableName}\` ${whereSql}`, params);
    const total = countRow ? Number(countRow.total) : 0;
    const totalPages = Math.ceil(total / limit) || 1;

    const dataSql = `
      SELECT * FROM \`${this.tableName}\`
      ${whereSql}
      ORDER BY \`${orderByCol}\` ${orderDir}, \`id\` DESC
      LIMIT ${limit} OFFSET ${offset}
    `;
    const rows = await db.all(dataSql, params);

    return {
      data: rows.map(rowToCamel),
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  async list(options = {}) {
    const orderByCol = safeOrderByColumn(options.orderBy || 'createdAt');
    const orderDir = (options.order || 'desc').toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    const limitClause = options.maxResults === null ? '' : `LIMIT ${parseInt(options.maxResults, 10) || 100}`;

    const { whereSql, params } = buildWhereClause(options);

    const sql = `
      SELECT * FROM \`${this.tableName}\`
      ${whereSql}
      ORDER BY \`${orderByCol}\` ${orderDir}, \`id\` ASC
      ${limitClause}
    `;

    const rows = await db.all(sql, params);
    return rows.map(rowToCamel);
  }

  async update(id, data, options = {}) {
    await this.getById(id);
    const timestamp = formatDbDate();
    const setClauses = [];
    const values = [];

    const IGNORE_KEYS = new Set(['id', 'createdAt', 'created_at', 'updatedAt', 'updated_at']);

    for (const [k, v] of Object.entries(data)) {
      if (IGNORE_KEYS.has(k)) continue;
      if (v !== undefined) {
        let val = v;
        if (typeof val === 'boolean' || val === 'true' || val === 'false') {
          val = (val === true || val === 'true') ? 1 : 0;
        }
        setClauses.push(`\`${safeColumnName(k)}\` = ?`);
        values.push(val);
      }
    }

    if (setClauses.length === 0) {
      return this.getById(id);
    }

    if (!options.skipUpdatedAt) {
      setClauses.push('`updated_at` = ?');
      values.push(timestamp);
    }
    values.push(id);

    const sql = `UPDATE \`${this.tableName}\` SET ${setClauses.join(', ')} WHERE \`id\` = ?`;
    await db.run(sql, values);

    return this.getById(id);
  }

  async delete(id) {
    await this.getById(id);
    await db.run(`DELETE FROM \`${this.tableName}\` WHERE \`id\` = ?`, [id]);
    return { id, deleted: true };
  }
}

module.exports = SqlService;
module.exports.rowToCamel = rowToCamel;
module.exports.toCamelCase = toCamelCase;
module.exports.toSnakeCase = toSnakeCase;
