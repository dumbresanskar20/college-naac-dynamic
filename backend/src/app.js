/**
 * app.js — Express application assembly for College NAAC Portal
 */
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const hpp = require('hpp');
const path = require('path');

const corsOptions = require('./config/cors');
const { env } = require('./config/env');

const { requestId, sanitizeInput } = require('./middlewares/security');
const requestLogger = require('./middlewares/requestLogger');
const errorHandler = require('./middlewares/errorHandler');
const { apiLimiter } = require('./middlewares/rateLimiter');
const { requestTimeout } = require('./middlewares/timeout');

const routes = require('./routes');
const { NotFoundError } = require('./utils/ApiError');

const app = express();

app.set('trust proxy', 1);

// 1. Request ID
app.use(requestId);

// 2. Security Headers (Helmet)
const cspDirectives = {
  defaultSrc: ["'self'"],
  scriptSrc: ["'self'", 'https://cdnjs.cloudflare.com'],
  styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://cdnjs.cloudflare.com'],
  fontSrc: ["'self'", 'https://fonts.gstatic.com', 'https://cdnjs.cloudflare.com'],
  imgSrc: ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com', 'https://*.cloudinary.com'],
  connectSrc: ["'self'", 'https://res.cloudinary.com', 'https://api.cloudinary.com'],
  frameSrc: ["'self'", 'https://www.google.com'],
  objectSrc: ["'none'"],
  baseUri: ["'self'"],
  formAction: ["'self'"],
};

if (env.PRODUCTION_DOMAIN) {
  cspDirectives.connectSrc.push(`https://${env.PRODUCTION_DOMAIN}`);
  cspDirectives.imgSrc.push(`https://${env.PRODUCTION_DOMAIN}`);
}

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      directives: cspDirectives,
    },
    hsts: env.IS_PRODUCTION ? { maxAge: 31536000, includeSubDomains: true, preload: true } : false,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);

// 3. CORS
app.use(cors(corsOptions));

// 4. Body Parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve ONLY public uploaded assets statically (private_uploads is never mounted statically)
app.use(['/uploads', '/api/uploads'], express.static(env.UPLOAD_DIR));

// 5. Input Sanitization
app.use(sanitizeInput);

// 6. HPP Protection
app.use(
  hpp({
    whitelist: [
      'category', 'status', 'tag', 'academicYear', 'departmentId',
      'programmeType', 'cycleId', 'criterionId', 'frameworkId', 'reportType',
    ],
  })
);

// 7. Compression
app.use(
  compression({
    threshold: 1024,
    filter: (req, res) => {
      if (req.headers['x-no-compression']) return false;
      return compression.filter(req, res);
    },
  })
);

// 8. Logging
app.use(requestLogger);

// 9. Rate Limiting
app.use('/api', apiLimiter);

// 10. Request Timeout
app.use(requestTimeout());

// 11. API Routes
app.use('/api', routes);

// Pretty /admin route -> admin.html
app.get(['/admin', '/admin/'], (req, res) => {
  res.sendFile(path.join(__dirname, '../../frontend/admin.html'));
});

if (typeof PhusionPassenger === 'undefined') {
  app.get('/', (req, res) => res.sendFile(path.join(__dirname, '../../frontend/index.html')));
}

// Legacy school URL redirects to new college URLs
const legacyRedirects = {
  '/primary-school.html': '/ug-programmes.html',
  '/secondary-school.html': '/pg-programmes.html',
  '/pre-primary-activities.html': '/research.html',
  '/ssc-toppers.html': '/university-toppers.html',
  '/parents.html': '/student-support.html',
  '/educational-trips.html': '/industrial-visits.html',
};
Object.entries(legacyRedirects).forEach(([oldPath, newPath]) => {
  app.get(oldPath, (req, res) => res.redirect(301, newPath));
});

// Serve frontend static files
app.use(express.static(path.join(__dirname, '../../frontend')));

// 12. 404 Handler
app.use((req, res, next) => {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl}`));
});

// 13. Global Error Handler
app.use(errorHandler);

module.exports = app;
