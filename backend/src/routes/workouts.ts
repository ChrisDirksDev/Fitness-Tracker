/**
 * Workout Routes
 * Handles workout creation, retrieval, and exercise logging
 */

import express from 'express';
import { z } from 'zod';
import { prisma } from '../utils/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Validation schemas
const createWorkoutSchema = z.object({
  name: z.string().optional(),
  notes: z.string().optional(),
  date: z.string().datetime().optional(),
  duration: z.number().int().positive().optional(),
  caloriesBurned: z.number().int().positive().optional(),
  exercises: z.array(z.object({
    name: z.string(),
    sets: z.number().int().positive(),
    reps: z.number().int().positive(),
    weight: z.number().positive().optional(),
    restSeconds: z.number().int().positive().optional(),
    notes: z.string().optional(),
  })).optional(),
});

const updateWorkoutSchema = z.object({
  name: z.string().optional(),
  notes: z.string().optional(),
  duration: z.number().int().positive().optional(),
  caloriesBurned: z.number().int().positive().optional(),
});

const addExerciseSchema = z.object({
  name: z.string(),
  sets: z.number().int().positive(),
  reps: z.number().int().positive(),
  weight: z.number().positive().optional(),
  restSeconds: z.number().int().positive().optional(),
  notes: z.string().optional(),
});

/**
 * GET /api/workouts
 * Get all workouts for the authenticated user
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

    const workouts = await prisma.workout.findMany({
      where,
      include: {
        exercises: {
          orderBy: { order: 'asc' },
        },
      },
      orderBy: { date: 'desc' },
      take: limit ? parseInt(limit as string) : undefined,
    });

    res.json(workouts);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch workouts' });
  }
});

/**
 * GET /api/workouts/:id
 * Get a specific workout by ID
 */
router.get('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const workout = await prisma.workout.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
      include: {
        exercises: {
          orderBy: { order: 'asc' },
        },
      },
    });

    if (!workout) {
      return res.status(404).json({ error: 'Workout not found' });
    }

    res.json(workout);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch workout' });
  }
});

/**
 * POST /api/workouts
 * Create a new workout
 */
router.post('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const data = createWorkoutSchema.parse(req.body);
    
    const workout = await prisma.workout.create({
      data: {
        userId: req.userId!,
        name: data.name,
        notes: data.notes,
        date: data.date ? new Date(data.date) : new Date(),
        duration: data.duration,
        caloriesBurned: data.caloriesBurned,
        exercises: data.exercises ? {
          create: data.exercises.map((ex, index) => ({
            name: ex.name,
            sets: ex.sets,
            reps: ex.reps,
            weight: ex.weight,
            restSeconds: ex.restSeconds,
            notes: ex.notes,
            order: index,
          })),
        } : undefined,
      },
      include: {
        exercises: {
          orderBy: { order: 'asc' },
        },
      },
    });

    res.status(201).json(workout);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to create workout' });
  }
});

/**
 * PUT /api/workouts/:id
 * Update a workout
 */
router.put('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const data = updateWorkoutSchema.parse(req.body);

    const workout = await prisma.workout.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
    });

    if (!workout) {
      return res.status(404).json({ error: 'Workout not found' });
    }

    const updated = await prisma.workout.update({
      where: { id: req.params.id },
      data,
      include: {
        exercises: {
          orderBy: { order: 'asc' },
        },
      },
    });

    res.json(updated);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to update workout' });
  }
});

/**
 * DELETE /api/workouts/:id
 * Delete a workout
 */
router.delete('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const workout = await prisma.workout.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
    });

    if (!workout) {
      return res.status(404).json({ error: 'Workout not found' });
    }

    await prisma.workout.delete({
      where: { id: req.params.id },
    });

    res.json({ message: 'Workout deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete workout' });
  }
});

/**
 * POST /api/workouts/:id/exercises
 * Add an exercise to a workout
 */
router.post('/:id/exercises', authenticate, async (req: AuthRequest, res) => {
  try {
    const data = addExerciseSchema.parse(req.body);

    const workout = await prisma.workout.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
      include: {
        exercises: true,
      },
    });

    if (!workout) {
      return res.status(404).json({ error: 'Workout not found' });
    }

    const order = workout.exercises.length;

    const exercise = await prisma.exercise.create({
      data: {
        workoutId: req.params.id,
        name: data.name,
        sets: data.sets,
        reps: data.reps,
        weight: data.weight,
        restSeconds: data.restSeconds,
        notes: data.notes,
        order,
      },
    });

    res.status(201).json(exercise);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to add exercise' });
  }
});

/**
 * GET /api/workouts/stats/summary
 * Get workout statistics summary
 */
router.get('/stats/summary', authenticate, async (req: AuthRequest, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const where: any = { userId: req.userId };
    
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate as string);
      if (endDate) where.date.lte = new Date(endDate as string);
    }

    const [totalWorkouts, totalExercises, totalCaloriesBurned, recentWorkouts] = await Promise.all([
      prisma.workout.count({ where }),
      prisma.exercise.count({
        where: {
          workout: where,
        },
      }),
      prisma.workout.aggregate({
        where,
        _sum: {
          caloriesBurned: true,
        },
      }),
      prisma.workout.findMany({
        where,
        take: 5,
        orderBy: { date: 'desc' },
        include: {
          exercises: true,
        },
      }),
    ]);

    res.json({
      totalWorkouts,
      totalExercises,
      totalCaloriesBurned: totalCaloriesBurned._sum.caloriesBurned || 0,
      recentWorkouts,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch workout stats' });
  }
});

export default router;

