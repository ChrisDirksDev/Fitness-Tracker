/**
 * Habit API Routes
 * Handles habit creation, tracking, and completion management
 */

import { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { prisma } from '../../backend/src/utils/prisma';
import { getRouteSegments, matchRoute, jsonResponse, errorResponse, AuthRequest } from '../_utils/helpers';
import { requireAuth } from '../_utils/auth';
import { handleError } from '../_utils/errorHandler';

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

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const segments = getRouteSegments(req);
    const method = req.method;
    const route = segments.join('/');

    // GET /api/habits
    if (method === 'GET' && route === '') {
      return await requireAuth(handleGetHabits)(req as AuthRequest, res);
    }

    // GET /api/habits/stats/summary
    if (method === 'GET' && route === 'stats/summary') {
      return await requireAuth(handleGetHabitStats)(req as AuthRequest, res);
    }

    // POST /api/habits
    if (method === 'POST' && route === '') {
      return await requireAuth(handleCreateHabit)(req as AuthRequest, res);
    }

    // GET /api/habits/:id
    const idMatch = matchRoute(segments, [':id']);
    if (method === 'GET' && idMatch.match) {
      return await requireAuth(handleGetHabit)(req as AuthRequest, res, idMatch.params.id);
    }

    // PUT /api/habits/:id
    if (method === 'PUT' && idMatch.match) {
      return await requireAuth(handleUpdateHabit)(req as AuthRequest, res, idMatch.params.id);
    }

    // DELETE /api/habits/:id
    if (method === 'DELETE' && idMatch.match) {
      return await requireAuth(handleDeleteHabit)(req as AuthRequest, res, idMatch.params.id);
    }

    // POST /api/habits/:id/complete
    const completeMatch = matchRoute(segments, [':id', 'complete']);
    if (method === 'POST' && completeMatch.match) {
      return await requireAuth(handleToggleCompletion)(req as AuthRequest, res, completeMatch.params.id);
    }

    return errorResponse(res, 404, 'Route not found');
  } catch (error) {
    return handleError(error, res);
  }
}

async function handleGetHabits(req: AuthRequest, res: VercelResponse) {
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

  return jsonResponse(res, 200, habits);
}

async function handleGetHabit(req: AuthRequest, res: VercelResponse, id: string) {
  const habit = await prisma.habit.findFirst({
    where: {
      id,
      userId: req.userId,
    },
    include: {
      completions: {
        orderBy: { date: 'desc' },
      },
    },
  });

  if (!habit) {
    return errorResponse(res, 404, 'Habit not found');
  }

  return jsonResponse(res, 200, habit);
}

async function handleCreateHabit(req: AuthRequest, res: VercelResponse) {
  const data = createHabitSchema.parse(req.body);

  const habit = await prisma.habit.create({
    data: {
      userId: req.userId!,
      name: data.name,
      description: data.description,
      color: data.color || '#3B82F6',
    },
  });

  return jsonResponse(res, 201, habit);
}

async function handleUpdateHabit(req: AuthRequest, res: VercelResponse, id: string) {
  const data = updateHabitSchema.parse(req.body);

  const habit = await prisma.habit.findFirst({
    where: {
      id,
      userId: req.userId,
    },
  });

  if (!habit) {
    return errorResponse(res, 404, 'Habit not found');
  }

  const updated = await prisma.habit.update({
    where: { id },
    data,
  });

  return jsonResponse(res, 200, updated);
}

async function handleDeleteHabit(req: AuthRequest, res: VercelResponse, id: string) {
  const habit = await prisma.habit.findFirst({
    where: {
      id,
      userId: req.userId,
    },
  });

  if (!habit) {
    return errorResponse(res, 404, 'Habit not found');
  }

  await prisma.habit.delete({
    where: { id },
  });

  return jsonResponse(res, 200, { message: 'Habit deleted successfully' });
}

async function handleToggleCompletion(req: AuthRequest, res: VercelResponse, id: string) {
  const data = toggleCompletionSchema.parse(req.body);
  const targetDate = data.date ? new Date(data.date) : new Date();
  
  // Set to start of day for consistent date comparison
  const startOfDay = new Date(targetDate);
  startOfDay.setHours(0, 0, 0, 0);
  
  const endOfDay = new Date(targetDate);
  endOfDay.setHours(23, 59, 59, 999);

  const habit = await prisma.habit.findFirst({
    where: {
      id,
      userId: req.userId,
    },
  });

  if (!habit) {
    return errorResponse(res, 404, 'Habit not found');
  }

  // Check if completion already exists
  const existing = await prisma.habitCompletion.findFirst({
    where: {
      habitId: id,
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
    return jsonResponse(res, 200, updated);
  } else {
    // Create new completion
    const completion = await prisma.habitCompletion.create({
      data: {
        habitId: id,
        date: startOfDay,
        completed: data.completed !== undefined ? data.completed : true,
        notes: data.notes,
      },
    });
    return jsonResponse(res, 201, completion);
  }
}

async function handleGetHabitStats(req: AuthRequest, res: VercelResponse) {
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

  return jsonResponse(res, 200, { stats, period: { start, end } });
}
