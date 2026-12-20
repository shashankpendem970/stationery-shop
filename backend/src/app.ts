import express from 'express';
import path from 'path';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import { authenticate } from './middleware/auth';
import { csrfProtection } from './middleware/csrf';
import { notFoundHandler, errorHandler } from './middleware/errorHandler';
import apiV1Routes from './routes';

export const app = express();

// Trust first reverse proxy (Render) for accurate client IP & rate limiting
app.set('trust proxy', 1);

// Security headers with cross-origin asset allowance
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Explicit CORS configuration for frontend (supports comma-separated origins)
const parsedEnvOrigins = env.CORS_ORIGIN.split(',')
  .map((o) => o.trim())
  .filter((o) => {
    if (!o || o === '*') return false;
    try {
      const parsed = new URL(o);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  })
  .map((o) => new URL(o).origin);

const allowedOrigins = Array.from(
  new Set([
    ...parsedEnvOrigins,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5174',
  ])
);
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. mobile apps, curl, server-to-server)
      if (!origin) {
        return callback(null, true);
      }
      if (
        allowedOrigins.includes(origin) ||
        (env.NODE_ENV !== 'production' &&
          /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})(:\d+)?$/.test(origin))
      ) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS policy.`));
    },
    credentials: true,
  })
);

// Cookie parsing
app.use(cookieParser());

// Request body parser with 1mb size limit
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Global authentication session resolver
app.use(authenticate);

// CSRF protection for cookie-authenticated state mutations
app.use(csrfProtection);

// Mount API v1 routes
app.use('/api/v1', apiV1Routes);

// Static uploads directory for enquiry attachments
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// 404 Fallback for unmapped endpoints
app.use(notFoundHandler);

// Centralized error handler
app.use(errorHandler);
