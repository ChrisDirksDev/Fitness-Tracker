/**
 * Habit Routes
 * Handles habit creation, tracking, and completion management
 */

import express from 'express';
import { z } from 'zod';
import { prisma } from '../utils/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Validation schemas
const createHabitSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  color: z.string().optional(),
});

const updateHabitSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  color: z.string().optional(),
});

const toggleCompletionSchema = z.object({
  date: z.string().datetime().optional(),
  completed: z.boolean().optional(),
  notes: z.string().optional(),
});

/**
 * GET /api/habits
 * Get all habits for the authenticated user
 */
router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const habits = await prisma.habit.findMany({
      where: { userId: req.userId },
      include: {
        completions: {
          orderBy: { date: 'desc' },
          take: 30, // Last 30 days
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(habits);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch habits' });
  }
});

/**
 * GET /api/habits/:id
 * Get a specific habit
 */
router.get('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const habit = await prisma.habit.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
      include: {
        completions: {
          orderBy: { date: 'desc' },
        },
      },
    });

    if (!habit) {
      return res.status(404).json({ error: 'Habit not found' });
    }

    res.json(habit);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch habit' });
  }
});

/**
 * POST /api/habits
 * Create a new habit
 */
router.post('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const data = createHabitSchema.parse(req.body);

    const habit = await prisma.habit.create({
      data: {
        userId: req.userId!,
        name: data.name,
        description: data.description,
        color: data.color || '#3B82F6',
      },
    });

    res.status(201).json(habit);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to create habit' });
  }
});

/**
 * PUT /api/habits/:id
 * Update a habit
 */
router.put('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const data = updateHabitSchema.parse(req.body);

    const habit = await prisma.habit.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
    });

    if (!habit) {
      return res.status(404).json({ error: 'Habit not found' });
    }

    const updated = await prisma.habit.update({
      where: { id: req.params.id },
      data,
    });

    res.json(updated);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to update habit' });
  }
});

/**
 * DELETE /api/habits/:id
 * Delete a habit
 */
router.delete('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const habit = await prisma.habit.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
    });

    if (!habit) {
      return res.status(404).json({ error: 'Habit not found' });
    }

    await prisma.habit.delete({
      where: { id: req.params.id },
    });

    res.json({ message: 'Habit deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete habit' });
  }
});

/**
 * POST /api/habits/:id/complete
 * Toggle habit completion for a specific date
 */
router.post('/:id/complete', authenticate, async (req: AuthRequest, res) => {
  try {
    const data = toggleCompletionSchema.parse(req.body);
    const targetDate = data.date ? new Date(data.date) : new Date();
    
    // Set to start of day for consistent date comparison
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const habit = await prisma.habit.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
    });

    if (!habit) {
      return res.status(404).json({ error: 'Habit not found' });
    }

    // Check if completion already exists
    const existing = await prisma.habitCompletion.findFirst({
      where: {
        habitId: req.params.id,
        date: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

    if (existing) {
      // Update existing completion
      const updated = await prisma.habitCompletion.update({
        where: { id: existing.id },
        data: {
          completed: data.completed !== undefined ? data.completed : !existing.completed,
          notes: data.notes,
        },
      });
      return res.json(updated);
    } else {
      // Create new completion
      const completion = await prisma.habitCompletion.create({
        data: {
          habitId: req.params.id,
          date: startOfDay,
          completed: data.completed !== undefined ? data.completed : true,
          notes: data.notes,
        },
      });
      return res.status(201).json(completion);
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to toggle habit completion' });
  }
});

/**
 * GET /api/habits/stats/summary
 * Get habit completion statistics
 */
router.get('/stats/summary', authenticate, async (req: AuthRequest, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const start = startDate ? new Date(startDate as string) : new Date();
    start.setDate(start.getDate() - 30); // Default to last 30 days
    
    const end = endDate ? new Date(endDate as string) : new Date();

    const habits = await prisma.habit.findMany({
      where: { userId: req.userId },
      include: {
        completions: {
          where: {
            date: {
              gte: start,
              lte: end,
            },
          },
        },
      },
    });

    const stats = habits.map(habit => {
      const totalDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
      const completedDays = habit.completions.filter(c => c.completed).length;
      const completionRate = totalDays > 0 ? (completedDays / totalDays) * 100 : 0;

      return {
        habitId: habit.id,
        habitName: habit.name,
        totalDays,
        completedDays,
        completionRate: Math.round(completionRate * 10) / 10,
      };
    });

    res.json({ stats, period: { start, end } });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch habit stats' });
  }
});

export default router;

