/**
 * Nutrition API Routes
 * Handles meal logging, food database, and nutrition tracking
 */

import { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { prisma } from '../../backend/src/utils/prisma';
import { getRouteSegments, matchRoute, jsonResponse, errorResponse, AuthRequest } from '../_utils/helpers';
import { requireAuth } from '../_utils/auth';
import { handleError } from '../_utils/errorHandler';

// Validation schemas
const createMealSchema = z.object({
  foodId: z.string().uuid(),
  quantity: z.number().positive(),
  mealType: z.enum(['breakfast', 'lunch', 'dinner', 'snack']),
  date: z.string().datetime().optional(),
  notes: z.string().optional(),
});

const createFoodSchema = z.object({
  name: z.string().min(1),
  brand: z.string().optional(),
  calories: z.number().int().positive(),
  protein: z.number().positive(),
  carbs: z.number().positive(),
  fat: z.number().positive(),
  fiber: z.number().positive().optional(),
  servingSize: z.number().positive().optional(),
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const segments = getRouteSegments(req);
    const method = req.method;
    const route = segments.join('/');

    // GET /api/nutrition/foods
    if (method === 'GET' && route === 'foods') {
      return await handleSearchFoods(req, res);
    }

    // POST /api/nutrition/foods
    if (method === 'POST' && route === 'foods') {
      return await requireAuth(handleCreateFood)(req as AuthRequest, res);
    }

    // GET /api/nutrition/meals
    if (method === 'GET' && route === 'meals') {
      return await requireAuth(handleGetMeals)(req as AuthRequest, res);
    }

    // POST /api/nutrition/meals
    if (method === 'POST' && route === 'meals') {
      return await requireAuth(handleCreateMeal)(req as AuthRequest, res);
    }

    // DELETE /api/nutrition/meals/:id
    const mealIdMatch = matchRoute(segments, ['meals', ':id']);
    if (method === 'DELETE' && mealIdMatch.match) {
      return await requireAuth(handleDeleteMeal)(req as AuthRequest, res, mealIdMatch.params.id);
    }

    // GET /api/nutrition/daily-summary
    if (method === 'GET' && route === 'daily-summary') {
      return await requireAuth(handleGetDailySummary)(req as AuthRequest, res);
    }

    return errorResponse(res, 404, 'Route not found');
  } catch (error) {
    return handleError(error, res);
  }
}

async function handleSearchFoods(req: VercelRequest, res: VercelResponse) {
  const { search, limit = '20' } = req.query;
  
  const where: any = {};
  if (search) {
    where.name = {
      contains: search as string,
      mode: 'insensitive',
    };
  }

  const foods = await prisma.food.findMany({
    where,
    take: parseInt(limit as string),
    orderBy: { name: 'asc' },
  });

  return jsonResponse(res, 200, foods);
}

async function handleCreateFood(req: AuthRequest, res: VercelResponse) {
  const data = createFoodSchema.parse(req.body);

  const food = await prisma.food.create({
    data: {
      name: data.name,
      brand: data.brand,
      calories: data.calories,
      protein: data.protein,
      carbs: data.carbs,
      fat: data.fat,
      fiber: data.fiber,
      servingSize: data.servingSize || 100,
    },
  });

  return jsonResponse(res, 201, food);
}

async function handleGetMeals(req: AuthRequest, res: VercelResponse) {
  const { startDate, endDate, mealType } = req.query;
  
  const where: any = { userId: req.userId };
  
  if (startDate || endDate) {
    where.date = {};
    if (startDate) where.date.gte = new Date(startDate as string);
    if (endDate) where.date.lte = new Date(endDate as string);
  }
  
  if (mealType) {
    where.mealType = mealType;
  }

  const meals = await prisma.meal.findMany({
    where,
    include: {
      food: true,
    },
    orderBy: { date: 'desc' },
  });

  return jsonResponse(res, 200, meals);
}

async function handleCreateMeal(req: AuthRequest, res: VercelResponse) {
  const data = createMealSchema.parse(req.body);

  const meal = await prisma.meal.create({
    data: {
      userId: req.userId!,
      foodId: data.foodId,
      quantity: data.quantity,
      mealType: data.mealType,
      date: data.date ? new Date(data.date) : new Date(),
      notes: data.notes,
    },
    include: {
      food: true,
    },
  });

  return jsonResponse(res, 201, meal);
}

async function handleDeleteMeal(req: AuthRequest, res: VercelResponse, id: string) {
  const meal = await prisma.meal.findFirst({
    where: {
      id,
      userId: req.userId,
    },
  });

  if (!meal) {
    return errorResponse(res, 404, 'Meal not found');
  }

  await prisma.meal.delete({
    where: { id },
  });

  return jsonResponse(res, 200, { message: 'Meal deleted successfully' });
}

async function handleGetDailySummary(req: AuthRequest, res: VercelResponse) {
  const { date } = req.query;
  const targetDate = date ? new Date(date as string) : new Date();
  
  // Set to start of day
  const startOfDay = new Date(targetDate);
  startOfDay.setHours(0, 0, 0, 0);
  
  // Set to end of day
  const endOfDay = new Date(targetDate);
  endOfDay.setHours(23, 59, 59, 999);

  const meals = await prisma.meal.findMany({
    where: {
      userId: req.userId,
      date: {
        gte: startOfDay,
        lte: endOfDay,
      },
    },
    include: {
      food: true,
    },
  });

  // Calculate totals
  let totalCalories = 0;
  let totalProtein = 0;
  let totalCarbs = 0;
  let totalFat = 0;
  let totalFiber = 0;

  meals.forEach(meal => {
    const ratio = meal.quantity / meal.food.servingSize;
    totalCalories += (meal.food.calories * ratio);
    totalProtein += (meal.food.protein * ratio);
    totalCarbs += (meal.food.carbs * ratio);
    totalFat += (meal.food.fat * ratio);
    if (meal.food.fiber) {
      totalFiber += (meal.food.fiber * ratio);
    }
  });

  // Group by meal type
  const mealsByType = {
    breakfast: meals.filter(m => m.mealType === 'breakfast'),
    lunch: meals.filter(m => m.mealType === 'lunch'),
    dinner: meals.filter(m => m.mealType === 'dinner'),
    snack: meals.filter(m => m.mealType === 'snack'),
  };

  return jsonResponse(res, 200, {
    date: targetDate.toISOString().split('T')[0],
    totals: {
      calories: Math.round(totalCalories),
      protein: Math.round(totalProtein * 10) / 10,
      carbs: Math.round(totalCarbs * 10) / 10,
      fat: Math.round(totalFat * 10) / 10,
      fiber: Math.round(totalFiber * 10) / 10,
    },
    meals: mealsByType,
    mealCount: meals.length,
  });
}
