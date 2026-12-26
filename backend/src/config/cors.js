/**
 * cors.js — CORS configuration
 *
 * Normalizes trailing slashes, permits whitelisted origins, configured production domain,
 * and strict same-host requests cleanly.
 */
const { env } = require('./env');

function normalizeIncomingOrigin(origin) {
  return String(origin || '').trim().replace(/\/+$/, '');
}

const baseCorsConfig = {
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['X-Total-Count', 'X-Total-Pages', 'X-Request-Id'],
  maxAge: 86400,
};

function corsOptionsDelegate(req, callback) {
  const rawOrigin = req.header('Origin');
  if (!rawOrigin) {
    return callback(null, { ...baseCorsConfig, origin: false });
  }

  const normalizedOrigin = normalizeIncomingOrigin(rawOrigin);

  // Explicit whitelist match (trailing slashes already normalized)
  if (env.ALLOWED_ORIGINS.includes(normalizedOrigin)) {
    return callback(null, { ...baseCorsConfig, origin: true });
  }

  // Same-host match (prevents spurious CORS errors on same-origin POST behind reverse proxies)
  try {
    const parsedOrigin = new URL(normalizedOrigin);
    const reqHost = req.get('x-forwarded-host') || req.get('host') || '';
    if (reqHost && parsedOrigin.host.toLowerCase() === reqHost.split(',')[0].trim().toLowerCase()) {
      return callback(null, { ...baseCorsConfig, origin: true });
    }
    if (env.PRODUCTION_DOMAIN && parsedOrigin.hostname.toLowerCase() === env.PRODUCTION_DOMAIN.toLowerCase()) {
      return callback(null, { ...baseCorsConfig, origin: true });
    }
  } catch {
    // Fall through to rejection
  }

  // Development localhost / file:// allowances
  if (
    !env.IS_PRODUCTION &&
    (normalizedOrigin.includes('localhost') || normalizedOrigin.includes('127.0.0.1') || normalizedOrigin === 'null')
  ) {
    return callback(null, { ...baseCorsConfig, origin: true });
  }

  return callback(new Error(`Origin ${rawOrigin} not allowed by CORS`));
}

module.exports = corsOptionsDelegate;
