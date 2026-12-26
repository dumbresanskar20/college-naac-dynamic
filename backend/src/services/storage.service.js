/**
 * storage.service.js — Media & Document Storage Service
 *
 * Supports:
 *   - Public media/documents via Cloudinary (when configured) or /uploads/<folder>
 *   - Private confidential files strictly stored in private_uploads/<folder> (never exposed via static URLs)
 *   - Safe file resolution & deletion with path traversal protection
 */
const cloudinary = require('cloudinary').v2;
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { env } = require('../config/env');
const logger = require('../utils/logger');
const { BadRequestError, InternalError, NotFoundError } = require('../utils/ApiError');

let isCloudinaryConfigured = false;
if (env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  isCloudinaryConfigured = true;
  logger.info(`✅ Cloudinary configured for cloud: ${env.CLOUDINARY_CLOUD_NAME}`);
} else {
  logger.info('ℹ️  Cloudinary not configured. Storage will use local disk storage.');
}

function safeFolder(folder) {
  return String(folder || 'general').replace(/[^a-zA-Z0-9_-]/g, '');
}

class StorageService {
  /**
   * Upload a single file buffer.
   * When options.isPrivate is true, stores ONLY in private_uploads/ (never publicly exposed).
   */
  static async uploadFile(file, folder = 'general', options = {}) {
    if (!file || !file.buffer) {
      throw new BadRequestError('No file provided for upload');
    }

    const cleanFolder = safeFolder(folder) || 'general';
    const isPrivate = Boolean(options.isPrivate);
    const ext = path.extname(file.originalname || '').toLowerCase();
    const sanitizedBase = path.basename(file.originalname || 'file', ext)
      .replace(/[^a-zA-Z0-9-_]/g, '-')
      .substring(0, 40) || 'file';
    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const filenameWithExt = `${uniqueSuffix}-${sanitizedBase}${ext}`;

    // 1. Public uploads can use Cloudinary when configured
    if (!isPrivate && isCloudinaryConfigured) {
      try {
        const uploadResult = await new Promise((resolve, reject) => {
          const uploadStream = cloudinary.uploader.upload_stream(
            {
              folder: `${env.CLOUDINARY_FOLDER}/${cleanFolder}`,
              public_id: `${uniqueSuffix}-${sanitizedBase}`,
              resource_type: 'auto',
            },
            (error, result) => {
              if (error) return reject(error);
              resolve(result);
            }
          );
          uploadStream.end(file.buffer);
        });

        logger.info(`[Storage] Cloudinary upload successful: ${uploadResult.secure_url}`);
        return {
          url: uploadResult.secure_url,
          publicId: uploadResult.public_id,
          fileName: file.originalname,
          contentType: file.mimetype,
          size: file.size,
          storage: 'cloudinary',
          isPrivate: false,
        };
      } catch (err) {
        logger.warn(`[Storage] Cloudinary upload failed (${err.message}) — falling back to local disk.`);
      }
    }

    // 2. Local Disk Storage (private or public)
    try {
      const baseRoot = isPrivate ? env.PRIVATE_UPLOAD_DIR : env.UPLOAD_DIR;
      const targetDir = path.join(baseRoot, cleanFolder);
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      const filePath = path.join(targetDir, filenameWithExt);
      fs.writeFileSync(filePath, file.buffer);

      if (isPrivate) {
        const privateRef = `private:${cleanFolder}/${filenameWithExt}`;
        logger.info(`[Storage] Saved private file securely: ${privateRef}`);
        return {
          url: '',
          publicId: privateRef,
          fileName: file.originalname,
          contentType: file.mimetype,
          size: file.size,
          storage: 'private-local',
          isPrivate: true,
        };
      }

      const localUrl = `/uploads/${cleanFolder}/${filenameWithExt}`;
      logger.info(`[Storage] Saved to local disk: ${localUrl}`);
      return {
        url: localUrl,
        publicId: `local:${cleanFolder}/${filenameWithExt}`,
        fileName: file.originalname,
        contentType: file.mimetype,
        size: file.size,
        storage: 'local',
        isPrivate: false,
      };
    } catch (diskErr) {
      logger.error(`[Storage] Local disk upload failed: ${diskErr.message}`);
      throw new InternalError(`Failed to save file: ${diskErr.message}`);
    }
  }

  static async uploadMultiple(files, folder = 'gallery', options = {}) {
    if (!files || !Array.isArray(files) || files.length === 0) {
      return [];
    }
    return Promise.all(files.map((file) => this.uploadFile(file, folder, options)));
  }

  /**
   * Resolve safe absolute path for a local: or private: stored file
   */
  static resolveLocalFilePath(publicId) {
    if (!publicId || typeof publicId !== 'string') return null;

    let baseDir = null;
    let relPath = '';
    if (publicId.startsWith('private:')) {
      baseDir = path.resolve(env.PRIVATE_UPLOAD_DIR);
      relPath = publicId.slice('private:'.length);
    } else if (publicId.startsWith('local:')) {
      baseDir = path.resolve(env.UPLOAD_DIR);
      relPath = publicId.slice('local:'.length);
    } else {
      return null;
    }

    const fullPath = path.resolve(baseDir, relPath);
    if (!fullPath.startsWith(baseDir + path.sep)) {
      throw new BadRequestError('Invalid file storage path.');
    }
    if (!fs.existsSync(fullPath)) {
      throw new NotFoundError('Stored file');
    }
    return fullPath;
  }

  /**
   * Move a stored file between public and private directories when document visibility changes
   */
  static async relocateVisibility(publicId, fileUrl, makePrivate) {
    if (!publicId) return { publicId, fileUrl };
    const isCurrentlyPrivate = publicId.startsWith('private:');
    if (makePrivate === isCurrentlyPrivate) return { publicId, fileUrl };

    if (publicId.startsWith('local:') || publicId.startsWith('private:')) {
      const oldFullPath = this.resolveLocalFilePath(publicId);
      const rel = publicId.replace(/^(local|private):/, '');
      const targetRoot = makePrivate ? path.resolve(env.PRIVATE_UPLOAD_DIR) : path.resolve(env.UPLOAD_DIR);
      const newFullPath = path.resolve(targetRoot, rel);
      if (!newFullPath.startsWith(targetRoot + path.sep)) {
        throw new BadRequestError('Invalid relocation path.');
      }
      fs.mkdirSync(path.dirname(newFullPath), { recursive: true });
      fs.renameSync(oldFullPath, newFullPath);
      return {
        publicId: `${makePrivate ? 'private' : 'local'}:${rel}`,
        fileUrl: makePrivate ? '' : `/uploads/${rel.replace(/\\/g, '/')}`,
      };
    }

    // If Cloudinary public file is made private, download into private_uploads and remove public asset
    if (makePrivate && fileUrl && fileUrl.startsWith('https://')) {
      try {
        const resp = await fetch(fileUrl);
        if (resp.ok) {
          const arrayBuf = await resp.arrayBuffer();
          const buffer = Buffer.from(arrayBuf);
          const fileName = path.basename(new URL(fileUrl).pathname) || 'document';
          const saved = await this.uploadFile(
            { buffer, originalname: fileName, mimetype: resp.headers.get('content-type') || 'application/octet-stream', size: buffer.length },
            'documents',
            { isPrivate: true }
          );
          await this.deleteFile(publicId);
          return { publicId: saved.publicId, fileUrl: '' };
        }
      } catch (err) {
        logger.warn('[Storage] Failed to relocate Cloudinary asset to private storage:', err.message);
      }
    }

    return { publicId, fileUrl: makePrivate ? '' : fileUrl };
  }

  static async deleteFile(publicId) {
    if (!publicId) return false;

    try {
      if (publicId.startsWith('local:') || publicId.startsWith('private:')) {
        const baseDir = publicId.startsWith('private:')
          ? path.resolve(env.PRIVATE_UPLOAD_DIR)
          : path.resolve(env.UPLOAD_DIR);
        const rel = publicId.replace(/^(local|private):/, '');
        const fullPath = path.resolve(baseDir, rel);
        if (fullPath.startsWith(baseDir + path.sep) && fs.existsSync(fullPath)) {
          fs.unlinkSync(fullPath);
          logger.info(`[Storage] Deleted local file: ${fullPath}`);
        }
        return true;
      }

      if (isCloudinaryConfigured) {
        await cloudinary.uploader.destroy(publicId);
        logger.info(`[Storage] Deleted Cloudinary asset: ${publicId}`);
        return true;
      }
    } catch (err) {
      logger.warn(`[Storage] Failed to delete asset ${publicId}: ${err.message}`);
    }
    return false;
  }
}

module.exports = StorageService;
