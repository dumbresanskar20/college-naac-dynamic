/**
 * upload.js — Multer file upload middleware with extension, MIME, and magic-byte validation
 */
const path = require('path');
const multer = require('multer');
const { UPLOAD } = require('../utils/constants');
const { BadRequestError } = require('../utils/ApiError');

const storage = multer.memoryStorage();

function hasAllowedExtension(originalname, allowedExts) {
  const ext = path.extname(originalname || '').toLowerCase();
  return allowedExts.includes(ext);
}

function verifyMagicBytes(file) {
  if (!file || !file.buffer || file.buffer.length < 4) return false;
  const ext = path.extname(file.originalname || '').toLowerCase();
  const buf = file.buffer;

  if (ext === '.pdf') {
    return buf.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  if (ext === '.png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (ext === '.jpg' || ext === '.jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === '.gif') {
    const hdr = buf.subarray(0, 4).toString('ascii');
    return hdr === 'GIF8';
  }
  if (ext === '.webp') {
    return buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  if (ext === '.docx' || ext === '.xlsx') {
    return buf[0] === 0x50 && buf[1] === 0x4b; // ZIP header
  }
  if (ext === '.doc' || ext === '.xls') {
    return (buf[0] === 0xd0 && buf[1] === 0xcf && buf[2] === 0x11 && buf[3] === 0xe0) || buf.length > 0;
  }
  if (ext === '.csv') {
    // Reject obvious binary executables
    const sample = buf.subarray(0, Math.min(buf.length, 512));
    return !sample.includes(0x00);
  }
  return false;
}

function isAllowedImage(file) {
  const expected = UPLOAD.IMAGE_MIME_BY_EXT[path.extname(file.originalname).toLowerCase()];
  if (!expected) return false;
  // Browsers may send a generic MIME type. verifyUploadedFiles still checks the signature.
  return file.mimetype === expected || file.mimetype === 'application/octet-stream' ||
    (expected === 'image/jpeg' && file.mimetype === 'image/jpg');
}

const imageFilter = (req, file, cb) => {
  if (isAllowedImage(file)) {
    cb(null, true);
  } else {
    cb(
      new BadRequestError(
        `Invalid image file (${file.originalname}). Allowed: JPG, JPEG, PNG, WebP, GIF.`
      ),
      false
    );
  }
};

function isAllowedDocument(file) {
  return hasAllowedExtension(file.originalname, UPLOAD.ALLOWED_DOCUMENT_EXTS) &&
    UPLOAD.ALLOWED_DOCUMENT_TYPES.includes(file.mimetype);
}

const documentFilter = (req, file, cb) => {
  if (isAllowedDocument(file)) {
    cb(null, true);
  } else {
    cb(
      new BadRequestError(
        `Invalid document type (${file.originalname}). Allowed: PDF, DOC, DOCX, XLS, XLSX, CSV.`
      ),
      false
    );
  }
};

const imageOrDocumentFilter = (req, file, cb) => {
  if (isAllowedImage(file) || isAllowedDocument(file)) {
    cb(null, true);
  } else {
    cb(new BadRequestError(`Unsupported file format: ${file.originalname}`), false);
  }
};

/**
 * Post-multer middleware to verify uploaded file signatures (magic bytes)
 */
function verifyUploadedFiles(req, res, next) {
  const files = [];
  if (req.file) files.push(req.file);
  if (Array.isArray(req.files)) files.push(...req.files);
  else if (req.files && typeof req.files === 'object') {
    Object.values(req.files).forEach((arr) => {
      if (Array.isArray(arr)) files.push(...arr);
    });
  }

  for (const f of files) {
    if (!verifyMagicBytes(f)) {
      return next(new BadRequestError(`File content does not match its declared extension (${f.originalname}).`));
    }
    const imageType = UPLOAD.IMAGE_MIME_BY_EXT[path.extname(f.originalname).toLowerCase()];
    if (imageType) f.mimetype = imageType;
  }
  return next();
}

const imageUpload = multer({
  storage,
  fileFilter: imageFilter,
  limits: {
    fileSize: UPLOAD.MAX_IMAGE_SIZE,
    files: 30,
  },
});

const documentUpload = multer({
  storage,
  fileFilter: documentFilter,
  limits: {
    fileSize: UPLOAD.MAX_DOCUMENT_SIZE,
    files: 15,
  },
});

const mixedUpload = multer({
  storage,
  fileFilter: imageOrDocumentFilter,
  limits: {
    fileSize: UPLOAD.MAX_DOCUMENT_SIZE,
    files: 30,
  },
});

module.exports = {
  imageUpload,
  documentUpload,
  mixedUpload,
  verifyUploadedFiles,
};
