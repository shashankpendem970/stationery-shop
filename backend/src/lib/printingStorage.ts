import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { PDFDocument } from 'pdf-lib';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';

// Private storage root outside public /uploads static directory
export const PRINTING_STORAGE_ROOT = path.resolve(process.cwd(), 'storage', 'printing_documents');

export const ALLOWED_PRINTING_EXTENSIONS = new Set([
  '.pdf',
  '.doc',
  '.docx',
  '.ppt',
  '.pptx',
  '.xls',
  '.xlsx',
  '.jpg',
  '.jpeg',
  '.png',
  '.heic',
  '.heif',
]);

export const EXTENSION_TO_MIME: Record<string, string[]> = {
  '.pdf': ['application/pdf'],
  '.doc': ['application/msword', 'application/octet-stream'],
  '.docx': [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/zip',
    'application/octet-stream',
  ],
  '.ppt': ['application/vnd.ms-powerpoint', 'application/octet-stream'],
  '.pptx': [
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/zip',
    'application/octet-stream',
  ],
  '.xls': ['application/vnd.ms-excel', 'application/octet-stream'],
  '.xlsx': [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/zip',
    'application/octet-stream',
  ],
  '.jpg': ['image/jpeg', 'image/pjpeg'],
  '.jpeg': ['image/jpeg', 'image/pjpeg'],
  '.png': ['image/png'],
  '.heic': ['image/heic', 'image/heif', 'application/octet-stream'],
  '.heif': ['image/heif', 'image/heic', 'application/octet-stream'],
};

export const CANONICAL_MIME_BY_EXT: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.heic': 'image/heic',
  '.heif': 'image/heif',
};

export function ensurePrintingStorageDir(): void {
  if (!fs.existsSync(PRINTING_STORAGE_ROOT)) {
    fs.mkdirSync(PRINTING_STORAGE_ROOT, { recursive: true, mode: 0o700 });
  }
}

function startsWithBytes(buf: Buffer, bytes: number[], offset = 0): boolean {
  if (buf.length < offset + bytes.length) return false;
  for (let i = 0; i < bytes.length; i++) {
    if (buf[offset + i] !== bytes[i]) return false;
  }
  return true;
}

function validateZipContent(buf: Buffer): boolean {
  // ZIP local file header PK\x03\x04 or empty archive PK\x05\x06
  return (
    startsWithBytes(buf, [0x50, 0x4b, 0x03, 0x04]) ||
    startsWithBytes(buf, [0x50, 0x4b, 0x05, 0x06])
  );
}

function validateOle2Content(buf: Buffer): boolean {
  // Legacy MS Office compound binary format D0 CF 11 E0 A1 B1 1A E1
  return startsWithBytes(buf, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
}

function validateHeicContent(buf: Buffer): boolean {
  if (buf.length < 12) return false;
  const boxType = buf.subarray(4, 8).toString('ascii');
  if (boxType !== 'ftyp') return false;
  const brand = buf.subarray(8, 12).toString('ascii').toLowerCase();
  return ['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1', 'heim', 'heis'].includes(brand);
}

export interface VerifiedDocumentInspection {
  extension: string;
  canonicalMimeType: string;
  detectedPages: number | null;
  pageCount: number;
  pageCountSource: 'AUTO_PDF' | 'IMAGE_SINGLE' | 'MANUAL';
  sha256: string;
}

/**
 * Validates file extension, MIME type, actual binary magic-byte header,
 * and parses PDF documents to reliably extract page counts.
 */
export async function inspectAndValidateDocumentBuffer(
  originalName: string,
  reportedMimeType: string,
  buffer: Buffer
): Promise<VerifiedDocumentInspection> {
  if (!buffer || buffer.length === 0) {
    throw new AppError(`File "${originalName}" is empty.`, 400, 'EMPTY_FILE');
  }

  const ext = path.extname(originalName).toLowerCase();
  if (!ALLOWED_PRINTING_EXTENSIONS.has(ext)) {
    throw new AppError(
      `Unsupported file extension "${ext || 'unknown'}" for "${originalName}". Allowed formats: PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, JPG, JPEG, PNG, HEIC.`,
      400,
      'INVALID_FILE_TYPE'
    );
  }

  const normalizedMime = (reportedMimeType || '').toLowerCase().trim();
  const allowedMimes = EXTENSION_TO_MIME[ext] || [];
  if (normalizedMime && !allowedMimes.includes(normalizedMime)) {
    throw new AppError(
      `MIME type "${reportedMimeType}" does not match extension "${ext}" for "${originalName}".`,
      400,
      'INVALID_FILE_MIME'
    );
  }

  let detectedPages: number | null = null;
  let pageCount = 1;
  let pageCountSource: 'AUTO_PDF' | 'IMAGE_SINGLE' | 'MANUAL' = 'MANUAL';

  if (ext === '.pdf') {
    const headerSlice = buffer.subarray(0, 1024).toString('latin1');
    if (!headerSlice.includes('%PDF-')) {
      throw new AppError(
        `File "${originalName}" does not contain a valid PDF header.`,
        400,
        'INVALID_FILE_CONTENT'
      );
    }

    try {
      const pdfDoc = await PDFDocument.load(buffer, {
        ignoreEncryption: true,
        updateMetadata: false,
      });
      const count = pdfDoc.getPageCount();
      if (!Number.isInteger(count) || count < 1) {
        throw new Error('Invalid PDF page count');
      }
      detectedPages = count;
      pageCount = count;
      pageCountSource = 'AUTO_PDF';
    } catch {
      throw new AppError(
        `Unable to read PDF structure for "${originalName}". Please ensure the PDF is not corrupted.`,
        400,
        'CORRUPTED_PDF'
      );
    }
  } else if (ext === '.png') {
    if (!startsWithBytes(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
      throw new AppError(
        `File "${originalName}" is not a valid PNG image.`,
        400,
        'INVALID_FILE_CONTENT'
      );
    }
    detectedPages = 1;
    pageCount = 1;
    pageCountSource = 'IMAGE_SINGLE';
  } else if (ext === '.jpg' || ext === '.jpeg') {
    if (!startsWithBytes(buffer, [0xff, 0xd8, 0xff])) {
      throw new AppError(
        `File "${originalName}" is not a valid JPEG image.`,
        400,
        'INVALID_FILE_CONTENT'
      );
    }
    detectedPages = 1;
    pageCount = 1;
    pageCountSource = 'IMAGE_SINGLE';
  } else if (ext === '.heic' || ext === '.heif') {
    if (!validateHeicContent(buffer)) {
      throw new AppError(
        `File "${originalName}" is not a valid HEIC/HEIF image container.`,
        400,
        'INVALID_FILE_CONTENT'
      );
    }
    detectedPages = 1;
    pageCount = 1;
    pageCountSource = 'IMAGE_SINGLE';
  } else if (ext === '.docx' || ext === '.pptx' || ext === '.xlsx') {
    if (!validateZipContent(buffer)) {
      throw new AppError(
        `File "${originalName}" does not match a valid Office Open XML (${ext.toUpperCase()}) archive.`,
        400,
        'INVALID_FILE_CONTENT'
      );
    }
    detectedPages = null;
    pageCount = 1;
    pageCountSource = 'MANUAL';
  } else if (ext === '.doc' || ext === '.ppt' || ext === '.xls') {
    if (!validateOle2Content(buffer)) {
      throw new AppError(
        `File "${originalName}" does not match a valid Microsoft Office (${ext.toUpperCase()}) binary document.`,
        400,
        'INVALID_FILE_CONTENT'
      );
    }
    detectedPages = null;
    pageCount = 1;
    pageCountSource = 'MANUAL';
  }

  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');

  return {
    extension: ext,
    canonicalMimeType: CANONICAL_MIME_BY_EXT[ext] || 'application/octet-stream',
    detectedPages,
    pageCount,
    pageCountSource,
    sha256,
  };
}

export function writeDocumentToPrivateStorage(
  originalName: string,
  extension: string,
  buffer: Buffer
): { storedFilename: string; storagePath: string } {
  ensurePrintingStorageDir();
  const baseSafe = path
    .basename(originalName, extension)
    .replace(/[^a-zA-Z0-9-_]/g, '_')
    .slice(0, 36);
  const randomId = crypto.randomBytes(12).toString('hex');
  const storedFilename = `${Date.now()}-${randomId}-${baseSafe || 'doc'}${extension}`;

  // Store inside YYYY-MM subfolder to keep directory tidy
  const now = new Date();
  const subFolder = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const targetDir = path.join(PRINTING_STORAGE_ROOT, subFolder);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true, mode: 0o700 });
  }

  const absolutePath = path.join(targetDir, storedFilename);
  fs.writeFileSync(absolutePath, buffer, { mode: 0o600 });

  return {
    storedFilename,
    storagePath: path.join(subFolder, storedFilename),
  };
}

export function resolvePrivateStoragePath(relativeStoragePath: string): string {
  const resolved = path.resolve(PRINTING_STORAGE_ROOT, relativeStoragePath);
  if (!resolved.startsWith(PRINTING_STORAGE_ROOT + path.sep)) {
    throw new AppError('Invalid document storage path.', 400, 'INVALID_STORAGE_PATH');
  }
  return resolved;
}

export function deleteFromPrivateStorage(relativeStoragePath: string): void {
  try {
    const abs = resolvePrivateStoragePath(relativeStoragePath);
    if (fs.existsSync(abs)) {
      fs.unlinkSync(abs);
    }
  } catch {
    // Ignore cleanup errors for missing files
  }
}

/**
 * HMAC-signed token binding a staged uploaded document to the uploading browser session
 * before/during customer authentication so no unauthenticated actor can claim or delete
 * another user's staged document IDs.
 */
export function signDocumentUploadToken(documentId: string, sha256: string): string {
  const payload = `${documentId}:${sha256}`;
  const mac = crypto
    .createHmac('sha256', env.SESSION_SECRET)
    .update(`print-doc:${payload}`)
    .digest('hex');
  return mac;
}

export function verifyDocumentUploadToken(
  documentId: string,
  sha256: string,
  token: string
): boolean {
  if (!token || typeof token !== 'string') return false;
  const expected = signDocumentUploadToken(documentId, sha256);
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(token.trim(), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
