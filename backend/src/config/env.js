/**
 * env.js — Environment configuration loader
 *
 * Loads .env (or ENV_FILE) and validates required settings without unsafe hardcoded secrets.
 */
const crypto = require('crypto');
const dotenv = require('dotenv');
const path = require('path');

const envPath = process.env.ENV_FILE
  ? path.resolve(process.env.ENV_FILE)
  : path.join(__dirname, '../../.env');

dotenv.config({ path: envPath });

const isProd = process.env.NODE_ENV === 'production';

// Ephemeral in-memory fallback only for non-production test/dev when JWT_SECRET is omitted
const ephemeralDevSecret = crypto.randomBytes(32).toString('hex');

function validateEnv() {
  const missing = [];
  if (!process.env.DB_HOST) missing.push('DB_HOST');
  if (!process.env.DB_NAME) missing.push('DB_NAME');
  if (!process.env.DB_USER) missing.push('DB_USER');

  if (isProd) {
    if (!process.env.DB_PASSWORD) missing.push('DB_PASSWORD');
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.startsWith('replace-')) {
      missing.push('JWT_SECRET');
    }
    if (missing.length > 0) {
      throw new Error(`Missing required production environment variables: ${missing.join(', ')}`);
    }
  } else {
    if (missing.length > 0) {
      console.warn(`⚠️  Missing database environment variables (${missing.join(', ')}). Check backend/.env.`);
    }
    if (!process.env.JWT_SECRET) {
      console.warn('⚠️  JWT_SECRET is not set in .env — using an ephemeral session secret for this process.');
    }
  }

  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY) {
    console.info('ℹ️  Cloudinary credentials not configured — using local disk storage.');
  }
}

const maxUploadMb = parseInt(process.env.MAX_UPLOAD_SIZE_MB, 10) || 25;

function normalizeOrigin(raw) {
  const s = String(raw || '').trim().replace(/\/+$/, '');
  if (!s) return '';
  try {
    return new URL(s).origin;
  } catch {
    return s;
  }
}

function normalizeDomainHost(raw) {
  return String(raw || '')
    .trim()
    .replace(/^https?:\/\//i, '')
    .split('/')[0]
    .replace(/\/+$/, '');
}

const cleanProductionDomain = normalizeDomainHost(process.env.PRODUCTION_DOMAIN);
const cleanFrontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5000').trim().replace(/\/+$/, '');
const rawAllowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(normalizeOrigin).filter(Boolean)
  : ['http://localhost:3000', 'http://localhost:5000', 'http://localhost:5500', 'http://127.0.0.1:5500'];

const allowedOriginSet = new Set(rawAllowedOrigins);
const frontendOrigin = normalizeOrigin(cleanFrontendUrl);
if (frontendOrigin) allowedOriginSet.add(frontendOrigin);
if (cleanProductionDomain) {
  allowedOriginSet.add(`https://${cleanProductionDomain}`);
  allowedOriginSet.add(`http://${cleanProductionDomain}`);
}

const env = {
  // Server
  PORT: process.env.PORT && !isNaN(Number(process.env.PORT))
    ? parseInt(process.env.PORT, 10)
    : (process.env.PORT || 5000),
  NODE_ENV: process.env.NODE_ENV || 'development',
  IS_PRODUCTION: isProd,
  IS_STAGING: process.env.NODE_ENV === 'staging',
  IS_DEVELOPMENT: !process.env.NODE_ENV || process.env.NODE_ENV === 'development',
  FRONTEND_URL: cleanFrontendUrl,

  // Database
  DB_HOST: process.env.DB_HOST || 'localhost',
  DB_PORT: parseInt(process.env.DB_PORT, 10) || 3306,
  DB_NAME: process.env.DB_NAME || 'college_naac_portal',
  DB_USER: process.env.DB_USER || '',
  DB_PASSWORD: process.env.DB_PASSWORD ?? '',

  // Auth / JWT
  JWT_SECRET: process.env.JWT_SECRET || ephemeralDevSecret,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',

  // Cloudinary
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || '',
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || '',
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || '',
  CLOUDINARY_FOLDER: process.env.CLOUDINARY_FOLDER || 'college_naac_portal',

  // Local Storage
  UPLOAD_DIR: process.env.UPLOAD_DIR
    ? path.resolve(path.join(__dirname, '../..'), process.env.UPLOAD_DIR)
    : path.join(__dirname, '../../uploads'),
  PRIVATE_UPLOAD_DIR: process.env.PRIVATE_UPLOAD_DIR
    ? path.resolve(path.join(__dirname, '../..'), process.env.PRIVATE_UPLOAD_DIR)
    : path.join(__dirname, '../../private_uploads'),
  MAX_UPLOAD_SIZE_BYTES: maxUploadMb * 1024 * 1024,

  // CORS
  ALLOWED_ORIGINS: Array.from(allowedOriginSet),

  PRODUCTION_DOMAIN: cleanProductionDomain,

  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
  RATE_LIMIT_MAX_REQUESTS: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 300,
  FORM_RATE_LIMIT_MAX: parseInt(process.env.FORM_RATE_LIMIT_MAX, 10) || 15,
  LOGIN_RATE_LIMIT_MAX: parseInt(process.env.LOGIN_RATE_LIMIT_MAX, 10) || 15,

  // Logging & Performance
  LOG_LEVEL: process.env.LOG_LEVEL || (isProd ? 'info' : 'debug'),
  REQUEST_TIMEOUT_MS: parseInt(process.env.REQUEST_TIMEOUT_MS, 10) || 30000,
  CACHE_MAX_AGE: parseInt(process.env.CACHE_MAX_AGE, 10) || 300,
};

module.exports = { env, validateEnv };
