/**
 * Error handling utilities for serverless functions
 */

import { VercelResponse } from '@vercel/node';
import { errorResponse } from './helpers';

export function handleError(error: unknown, res: VercelResponse) {
  console.error('Error:', error);

  // Handle Prisma errors
  if (error && typeof error === 'object' && 'name' in error) {
    if (error.name === 'PrismaClientKnownRequestError') {
      return errorResponse(res, 400, 'Database error', {
        message: error instanceof Error ? error.message : 'Unknown database error',
      });
    }
  }

  // Handle Zod validation errors
  if (error && typeof error === 'object' && 'name' in error && error.name === 'ZodError') {
    return errorResponse(res, 400, 'Validation error', {
      details: 'errors' in error ? error.errors : undefined,
    });
  }

  // Default error response
  return errorResponse(
    res,
    500,
    'Internal server error',
    process.env.NODE_ENV === 'development' && error instanceof Error
      ? { message: error.message }
      : undefined
  );
}
