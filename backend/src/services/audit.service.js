/**
 * audit.service.js — Administrative Audit Logging Service
 */
const { db } = require('../config/database');
const logger = require('../utils/logger');

class AuditService {
  /**
   * Record an administrative action in audit_logs.
   * Never throws into caller so primary operations remain resilient.
   */
  static async log(req, { action, module, entityId = null, summary, details = null }) {
    try {
      const user = req?.user || null;
      const ipAddress = req?.headers?.['x-forwarded-for']?.split(',')[0]?.trim() || req?.ip || null;
      const detailsJson = details ? JSON.stringify(details).slice(0, 8000) : null;

      await db.run(
        `INSERT INTO audit_logs
          (user_id, user_email, user_role, action, module, entity_id, summary, details_json, ip_address)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          user?.id || null,
          user?.email || null,
          user?.role || null,
          String(action || 'UPDATE').toUpperCase(),
          String(module || 'general'),
          entityId !== null && entityId !== undefined ? String(entityId) : null,
          String(summary || `${action} in ${module}`).slice(0, 500),
          detailsJson,
          ipAddress,
        ]
      );
    } catch (err) {
      logger.warn('[AuditLog] Failed to persist audit entry:', err.message);
    }
  }
}

module.exports = AuditService;
