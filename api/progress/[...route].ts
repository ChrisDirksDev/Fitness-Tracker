/**
 * Progress API Routes
 * Handles weight tracking, progress entries, and statistics
 */

import { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { prisma } from '../../backend/src/utils/prisma';
import { getRouteSegments, matchRoute, jsonResponse, errorResponse, AuthRequest } from '../_utils/helpers';
import { requireAuth } from '../_utils/auth';
import { handleError } from '../_utils/errorHandler';

// Validation schemas
const createProgressSchema = z.object({
  date: z.string().datetime().optional(),
  weight: z.number().positive().optional(),
  bodyFat: z.number().positive().max(100).optional(),
  muscleMass: z.number().positive().optional(),
  notes: z.string().optional(),
});

const updateProgressSchema = z.object({
  weight: z.number().positive().optional(),
  bodyFat: z.number().positive().max(100).optional(),
  muscleMass: z.number().positive().optional(),
  notes: z.string().optional(),
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const segments = getRouteSegments(req);
    const method = req.method;
    const route = segments.join('/');

    // GET /api/progress
    if (method === 'GET' && route === '') {
      return await requireAuth(handleGetProgress)(req as AuthRequest, res);
    }

    // GET /api/progress/stats/weight
    if (method === 'GET' && route === 'stats/weight') {
      return await requireAuth(handleGetWeightStats)(req as AuthRequest, res);
    }

    // POST /api/progress
    if (method === 'POST' && route === '') {
      return await requireAuth(handleCreateProgress)(req as AuthRequest, res);
    }

    // GET /api/progress/:id
    const idMatch = matchRoute(segments, [':id']);
    if (method === 'GET' && idMatch.match) {
      return await requireAuth(handleGetProgressEntry)(req as AuthRequest, res, idMatch.params.id);
    }

    // PUT /api/progress/:id
    if (method === 'PUT' && idMatch.match) {
      return await requireAuth(handleUpdateProgress)(req as AuthRequest, res, idMatch.params.id);
    }

    // DELETE /api/progress/:id
    if (method === 'DELETE' && idMatch.match) {
      return await requireAuth(handleDeleteProgress)(req as AuthRequest, res, idMatch.params.id);
    }

    return errorResponse(res, 404, 'Route not found');
  } catch (error) {
    return handleError(error, res);
  }
}

async function handleGetProgress(req: AuthRequest, res: VercelResponse) {
  const { startDate, endDate, limit } = req.query;
  
  const where: any = { userId: req.userId };
  
  if (startDate || endDate) {
    where.date = {};
    if (startDate) where.date.gte = new Date(startDate as string);
    if (endDate) where.date.lte = new Date(endDate as string);
  }

  const entries = await prisma.progressEntry.findMany({
    where,
    orderBy: { date: 'desc' },
    take: limit ? parseInt(limit as string) : undefined,
  });

  return jsonResponse(res, 200, entries);
}

async function handleGetProgressEntry(req: AuthRequest, res: VercelResponse, id: string) {
  const entry = await prisma.progressEntry.findFirst({
    where: {
      id,
      userId: req.userId,
    },
  });

  if (!entry) {
    return errorResponse(res, 404, 'Progress entry not found');
  }

  return jsonResponse(res, 200, entry);
}

async function handleCreateProgress(req: AuthRequest, res: VercelResponse) {
  const data = createProgressSchema.parse(req.body);

  const entry = await prisma.progressEntry.create({
    data: {
      userId: req.userId!,
      date: data.date ? new Date(data.date) : new Date(),
      weight: data.weight,
      bodyFat: data.bodyFat,
      muscleMass: data.muscleMass,
      notes: data.notes,
    },
  });

  return jsonResponse(res, 201, entry);
}

async function handleUpdateProgress(req: AuthRequest, res: VercelResponse, id: string) {
  const data = updateProgressSchema.parse(req.body);

  const entry = await prisma.progressEntry.findFirst({
    where: {
      id,
      userId: req.userId,
    },
  });

  if (!entry) {
    return errorResponse(res, 404, 'Progress entry not found');
  }

  const updated = await prisma.progressEntry.update({
    where: { id },
    data,
  });

  return jsonResponse(res, 200, updated);
}

async function handleDeleteProgress(req: AuthRequest, res: VercelResponse, id: string) {
  const entry = await prisma.progressEntry.findFirst({
    where: {
      id,
      userId: req.userId,
    },
  });

  if (!entry) {
    return errorResponse(res, 404, 'Progress entry not found');
  }

  await prisma.progressEntry.delete({
    where: { id },
  });

  return jsonResponse(res, 200, { message: 'Progress entry deleted successfully' });
}

async function handleGetWeightStats(req: AuthRequest, res: VercelResponse) {
  const { startDate, endDate } = req.query;
  
  const where: any = {
    userId: req.userId,
    weight: { not: null },
  };
  
  if (startDate || endDate) {
    where.date = {};
    if (startDate) where.date.gte = new Date(startDate as string);
    if (endDate) where.date.lte = new Date(endDate as string);
  }

  const entries = await prisma.progressEntry.findMany({
    where,
    orderBy: { date: 'asc' },
    select: {
      date: true,
      weight: true,
    },
  });

  if (entries.length === 0) {
    return jsonResponse(res, 200, {
      entries: [],
      currentWeight: null,
      startingWeight: null,
      weightChange: null,
      averageWeight: null,
    });
  }

  const weights = entries.map(e => e.weight!).filter(w => w !== null);
  const currentWeight = weights[weights.length - 1];
  const startingWeight = weights[0];
  const weightChange = currentWeight - startingWeight;
  const averageWeight = weights.reduce((a, b) => a + b, 0) / weights.length;

  return jsonResponse(res, 200, {
    entries,
    currentWeight,
    startingWeight,
    weightChange: Math.round(weightChange * 10) / 10,
    averageWeight: Math.round(averageWeight * 10) / 10,
  });
}
