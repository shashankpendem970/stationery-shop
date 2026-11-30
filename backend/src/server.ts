import { app } from './app';
import { env } from './config/env';
import { prisma } from './lib/prisma';

const server = app.listen(env.PORT, () => {
  console.log(`🚀 Stationery Shop REST API running at http://localhost:${env.PORT}/api/v1`);
  console.log(`🩺 Health check available at http://localhost:${env.PORT}/api/v1/health`);
});

// Graceful shutdown
async function gracefulShutdown(signal: string) {
  console.log(`\nReceived ${signal}. Gracefully closing HTTP server and database connections...`);
  server.close(async () => {
    await prisma.$disconnect();
    console.log('✅ PostgreSQL disconnected. Process exited cleanly.');
    process.exit(0);
  });
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
