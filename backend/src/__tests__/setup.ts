import path from 'path';
import dotenv from 'dotenv';

// Load dedicated test environment before any app or Prisma module is imported
const envTestPath = path.resolve(__dirname, '../../.env.test');
dotenv.config({ path: envTestPath, override: true });
process.env.NODE_ENV = 'test';

function assertIsolatedTestDatabase(): void {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl || !rawUrl.trim()) {
    throw new Error(
      'TEST SAFETY ABORT: DATABASE_URL is missing. Tests require backend/.env.test pointing to stationery_shop_test.'
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('TEST SAFETY ABORT: DATABASE_URL is not a valid URL.');
  }

  if (parsed.protocol !== 'postgresql:' && parsed.protocol !== 'postgres:') {
    throw new Error(`TEST SAFETY ABORT: Unsupported database protocol "${parsed.protocol}".`);
  }

  const host = parsed.hostname.toLowerCase();
  if (host !== 'localhost' && host !== '127.0.0.1') {
    throw new Error(
      `TEST SAFETY ABORT: Refusing to run tests against remote host "${parsed.hostname}". Only local PostgreSQL is allowed.`
    );
  }

  const dbName = parsed.pathname.replace(/^\//, '');
  if (dbName !== 'stationery_shop_test') {
    throw new Error(
      `TEST SAFETY ABORT: Expected database "stationery_shop_test", got "${dbName}".`
    );
  }
}

assertIsolatedTestDatabase();
