/**
 * Authentication middleware for Vercel serverless functions
 */

import { VercelRequest, VercelResponse } from '@vercel/node';
import jwt from 'jsonwebtoken';
import { AuthRequest, errorResponse } from './helpers';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-key';

/**
 * Extract and verify JWT token from request
 */
export function authenticate(
  req: AuthRequest,
  res: VercelResponse
): { authenticated: boolean; userId?: string } {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return { authenticated: false };
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return { authenticated: false };
    }

    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
    req.userId = decoded.userId;
    return { authenticated: true, userId: decoded.userId };
  } catch (error) {
    return { authenticated: false };
  }
}

/**
 * Middleware wrapper that requires authentication
 */
export function requireAuth(
  handler: (req: AuthRequest, res: VercelResponse) => Promise<void>
) {
  return async (req: AuthRequest, res: VercelResponse) => {
    const auth = authenticate(req, res);
    if (!auth.authenticated) {
      return errorResponse(res, 401, 'Unauthorized - Invalid or missing token');
    }
    return handler(req, res);
  };
}
