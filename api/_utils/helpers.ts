/**
 * Shared utilities for Vercel serverless functions
 */

import { VercelRequest, VercelResponse } from '@vercel/node';

export interface AuthRequest extends VercelRequest {
  userId?: string;
}

/**
 * Helper to send JSON responses
 */
export function jsonResponse(res: VercelResponse, status: number, data: any) {
  res.status(status).json(data);
}

/**
 * Helper to send error responses
 */
export function errorResponse(res: VercelResponse, status: number, error: string, details?: any) {
  res.status(status).json({ error, ...(details && { details }) });
}

/**
 * Extract route segments from catch-all route
 * For [...route].ts, req.query.route is an array of path segments
 */
export function getRouteSegments(req: VercelRequest): string[] {
  const route = req.query.route;
  if (Array.isArray(route)) {
    return route;
  }
  return route ? [route] : [];
}

/**
 * Match route pattern (e.g., ['me'] or ['profile'] or [':id'])
 */
export function matchRoute(segments: string[], pattern: string[]): { match: boolean; params: Record<string, string> } {
  if (segments.length !== pattern.length) {
    return { match: false, params: {} };
  }

  const params: Record<string, string> = {};
  for (let i = 0; i < segments.length; i++) {
    if (pattern[i].startsWith(':')) {
      // It's a parameter
      params[pattern[i].slice(1)] = segments[i];
    } else if (pattern[i] !== segments[i]) {
      // Exact match required
      return { match: false, params: {} };
    }
  }

  return { match: true, params };
}
