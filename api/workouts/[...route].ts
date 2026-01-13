/**
 * Workout API Routes
 * Handles workout creation, retrieval, and exercise logging
 */

import { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { prisma } from '../../backend/src/utils/prisma';
import { getRouteSegments, matchRoute, jsonResponse, errorResponse, AuthRequest } from '../_utils/helpers';
import { requireAuth } from '../_utils/auth';
import { handleError } from '../_utils/errorHandler';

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

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const segments = getRouteSegments(req);
    const method = req.method;
    const route = segments.join('/');

    // GET /api/workouts
    if (method === 'GET' && route === '') {
      return await requireAuth(handleGetWorkouts)(req as AuthRequest, res);
    }

    // GET /api/workouts/stats/summary
    if (method === 'GET' && route === 'stats/summary') {
      return await requireAuth(handleGetWorkoutStats)(req as AuthRequest, res);
    }

    // POST /api/workouts
    if (method === 'POST' && route === '') {
      return await requireAuth(handleCreateWorkout)(req as AuthRequest, res);
    }

    // GET /api/workouts/:id
    const idMatch = matchRoute(segments, [':id']);
    if (method === 'GET' && idMatch.match) {
      return await requireAuth(handleGetWorkout)(req as AuthRequest, res, idMatch.params.id);
    }

    // PUT /api/workouts/:id
    if (method === 'PUT' && idMatch.match) {
      return await requireAuth(handleUpdateWorkout)(req as AuthRequest, res, idMatch.params.id);
    }

    // DELETE /api/workouts/:id
    if (method === 'DELETE' && idMatch.match) {
      return await requireAuth(handleDeleteWorkout)(req as AuthRequest, res, idMatch.params.id);
    }

    // POST /api/workouts/:id/exercises
    const exerciseMatch = matchRoute(segments, [':id', 'exercises']);
    if (method === 'POST' && exerciseMatch.match) {
      return await requireAuth(handleAddExercise)(req as AuthRequest, res, exerciseMatch.params.id);
    }

    return errorResponse(res, 404, 'Route not found');
  } catch (error) {
    return handleError(error, res);
  }
}

async function handleGetWorkouts(req: AuthRequest, res: VercelResponse) {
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

  return jsonResponse(res, 200, workouts);
}

async function handleGetWorkout(req: AuthRequest, res: VercelResponse, id: string) {
  const workout = await prisma.workout.findFirst({
    where: {
      id,
      userId: req.userId,
    },
    include: {
      exercises: {
        orderBy: { order: 'asc' },
      },
    },
  });

  if (!workout) {
    return errorResponse(res, 404, 'Workout not found');
  }

  return jsonResponse(res, 200, workout);
}

async function handleCreateWorkout(req: AuthRequest, res: VercelResponse) {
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

  return jsonResponse(res, 201, workout);
}

async function handleUpdateWorkout(req: AuthRequest, res: VercelResponse, id: string) {
  const data = updateWorkoutSchema.parse(req.body);

  const workout = await prisma.workout.findFirst({
    where: {
      id,
      userId: req.userId,
    },
  });

  if (!workout) {
    return errorResponse(res, 404, 'Workout not found');
  }

  const updated = await prisma.workout.update({
    where: { id },
    data,
    include: {
      exercises: {
        orderBy: { order: 'asc' },
      },
    },
  });

  return jsonResponse(res, 200, updated);
}

async function handleDeleteWorkout(req: AuthRequest, res: VercelResponse, id: string) {
  const workout = await prisma.workout.findFirst({
    where: {
      id,
      userId: req.userId,
    },
  });

  if (!workout) {
    return errorResponse(res, 404, 'Workout not found');
  }

  await prisma.workout.delete({
    where: { id },
  });

  return jsonResponse(res, 200, { message: 'Workout deleted successfully' });
}

async function handleAddExercise(req: AuthRequest, res: VercelResponse, id: string) {
  const data = addExerciseSchema.parse(req.body);

  const workout = await prisma.workout.findFirst({
    where: {
      id,
      userId: req.userId,
    },
    include: {
      exercises: true,
    },
  });

  if (!workout) {
    return errorResponse(res, 404, 'Workout not found');
  }

  const order = workout.exercises.length;

  const exercise = await prisma.exercise.create({
    data: {
      workoutId: id,
      name: data.name,
      sets: data.sets,
      reps: data.reps,
      weight: data.weight,
      restSeconds: data.restSeconds,
      notes: data.notes,
      order,
    },
  });

  return jsonResponse(res, 201, exercise);
}

async function handleGetWorkoutStats(req: AuthRequest, res: VercelResponse) {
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

  return jsonResponse(res, 200, {
    totalWorkouts,
    totalExercises,
    totalCaloriesBurned: totalCaloriesBurned._sum.caloriesBurned || 0,
    recentWorkouts,
  });
}
