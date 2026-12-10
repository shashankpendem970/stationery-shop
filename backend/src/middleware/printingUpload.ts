import multer from 'multer';
import path from 'path';
import { Request, Response, NextFunction } from 'express';
import { AppError } from './errorHandler';
import { getActivePricingConfig } from '../lib/printingPricing';
import { ALLOWED_PRINTING_EXTENSIONS } from '../lib/printingStorage';

export async function handlePrintingDocumentUpload(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const config = await getActivePricingConfig();
    const maxFileSizeMb = Math.max(1, Math.min(100, config.maxFileSizeMb || 25));
    const maxBytes = maxFileSizeMb * 1024 * 1024;

    const upload = multer({
      storage: multer.memoryStorage(),
      limits: {
        fileSize: maxBytes,
        files: 1,
      },
      fileFilter: (_req, file, cb) => {
        const ext = path.extname(file.originalname || '').toLowerCase();
        if (!ALLOWED_PRINTING_EXTENSIONS.has(ext)) {
          return cb(
            new AppError(
              `Unsupported file format "${ext || 'unknown'}". Supported formats: PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, JPG, JPEG, PNG, HEIC.`,
              400,
              'INVALID_FILE_TYPE'
            )
          );
        }
        cb(null, true);
      },
    }).single('file');

    upload(req, res, (err: any) => {
      if (!err) return next();
      if (err instanceof AppError) return next(err);
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return next(
            new AppError(
              `File exceeds the maximum allowed size of ${maxFileSizeMb} MB.`,
              413,
              'FILE_TOO_LARGE',
              { maxFileSizeMb }
            )
          );
        }
        return next(new AppError(err.message || 'File upload failed.', 400, 'UPLOAD_ERROR'));
      }
      return next(err);
    });
  } catch (err) {
    next(err);
  }
}
