/**
 * Progress Routes
 * Handles weight tracking, progress entries, and statistics
 */

import express from 'express';
import { z } from 'zod';
import { prisma } from '../utils/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = express.Router();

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

/**
 * GET /api/progress
 * Get all progress entries for the authenticated user
 */
router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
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

    res.json(entries);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch progress entries' });
  }
});

/**
 * GET /api/progress/:id
 * Get a specific progress entry
 */
router.get('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const entry = await prisma.progressEntry.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
    });

    if (!entry) {
      return res.status(404).json({ error: 'Progress entry not found' });
    }

    res.json(entry);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch progress entry' });
  }
});

/**
 * POST /api/progress
 * Create a new progress entry
 */
router.post('/', authenticate, async (req: AuthRequest, res) => {
  try {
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

    res.status(201).json(entry);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to create progress entry' });
  }
});

/**
 * PUT /api/progress/:id
 * Update a progress entry
 */
router.put('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const data = updateProgressSchema.parse(req.body);

    const entry = await prisma.progressEntry.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
    });

    if (!entry) {
      return res.status(404).json({ error: 'Progress entry not found' });
    }

    const updated = await prisma.progressEntry.update({
      where: { id: req.params.id },
      data,
    });

    res.json(updated);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to update progress entry' });
  }
});

/**
 * DELETE /api/progress/:id
 * Delete a progress entry
 */
router.delete('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const entry = await prisma.progressEntry.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
    });

    if (!entry) {
      return res.status(404).json({ error: 'Progress entry not found' });
    }

    await prisma.progressEntry.delete({
      where: { id: req.params.id },
    });

    res.json({ message: 'Progress entry deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete progress entry' });
  }
});

/**
 * GET /api/progress/stats/weight
 * Get weight statistics and trends
 */
router.get('/stats/weight', authenticate, async (req: AuthRequest, res) => {
  try {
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
      return res.json({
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

    res.json({
      entries,
      currentWeight,
      startingWeight,
      weightChange: Math.round(weightChange * 10) / 10,
      averageWeight: Math.round(averageWeight * 10) / 10,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch weight stats' });
  }
});

export default router;

