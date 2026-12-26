/**
 * rateLimiter.js — Rate limiting middleware
 */
const rateLimit = require('express-rate-limit');
const { env } = require('../config/env');

function clientIp(req) {
  return req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip;
}

const apiLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.IS_DEVELOPMENT ? 10000 : env.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests — please try again later',
  },
  skip: (req) => {
    if (env.IS_DEVELOPMENT) return true;
    const ip = clientIp(req);
    return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
  },
  keyGenerator: clientIp,
});

const formLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.IS_DEVELOPMENT ? 1000 : env.FORM_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many form submissions — please wait before trying again',
  },
  skip: () => env.IS_DEVELOPMENT,
  keyGenerator: clientIp,
});

const loginLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.IS_DEVELOPMENT ? 100 : env.LOGIN_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    message: 'Too many failed login attempts — please wait 15 minutes before trying again.',
  },
  keyGenerator: clientIp,
});

module.exports = { apiLimiter, formLimiter, loginLimiter };
