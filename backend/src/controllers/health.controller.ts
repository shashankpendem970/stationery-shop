import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';

export async function getHealth(req: Request, res: Response, next: NextFunction) {
  try {
    // Ping PostgreSQL to confirm active connection
    await prisma.$queryRaw`SELECT 1`;

    return res.status(200).json({
      success: true,
      data: {
        status: 'ok',
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
        database: 'connected',
        environment: process.env.NODE_ENV || 'development',
      },
    });
  } catch (err) {
    next(err);
  }
}
