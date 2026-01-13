/**
 * Health Check Endpoint
 * Tests database connection and API status
 */

import { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../backend/src/utils/prisma';
import { jsonResponse, errorResponse } from './_utils/helpers';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    // Test database connection
    await prisma.$queryRaw`SELECT 1`;
    
    return jsonResponse(res, 200, {
      status: 'ok',
      message: 'Fitness Tracker API is running',
      database: 'connected',
    });
  } catch (error) {
    return jsonResponse(res, 503, {
      status: 'error',
      message: 'Fitness Tracker API is running',
      database: 'disconnected',
      error: error instanceof Error ? error.message : 'Database connection failed',
    });
  }
}
