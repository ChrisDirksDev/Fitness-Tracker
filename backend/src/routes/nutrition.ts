/**
 * Nutrition Routes
 * Handles meal logging, food database, and nutrition tracking
 */

import express from 'express';
import { z } from 'zod';
import { prisma } from '../utils/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = express.Router();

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

/**
 * GET /api/nutrition/foods
 * Search foods in the database
 */
router.get('/foods', async (req, res) => {
  try {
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

    res.json(foods);
  } catch (error) {
    res.status(500).json({ error: 'Failed to search foods' });
  }
});

/**
 * POST /api/nutrition/foods
 * Create a new food item (for custom foods)
 */
router.post('/foods', authenticate, async (req: AuthRequest, res) => {
  try {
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

    res.status(201).json(food);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to create food' });
  }
});

/**
 * GET /api/nutrition/meals
 * Get all meals for the authenticated user
 */
router.get('/meals', authenticate, async (req: AuthRequest, res) => {
  try {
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

    res.json(meals);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch meals' });
  }
});

/**
 * POST /api/nutrition/meals
 * Log a new meal
 */
router.post('/meals', authenticate, async (req: AuthRequest, res) => {
  try {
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

    res.status(201).json(meal);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to log meal' });
  }
});

/**
 * DELETE /api/nutrition/meals/:id
 * Delete a meal entry
 */
router.delete('/meals/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const meal = await prisma.meal.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
    });

    if (!meal) {
      return res.status(404).json({ error: 'Meal not found' });
    }

    await prisma.meal.delete({
      where: { id: req.params.id },
    });

    res.json({ message: 'Meal deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete meal' });
  }
});

/**
 * GET /api/nutrition/daily-summary
 * Get daily nutrition summary
 */
router.get('/daily-summary', authenticate, async (req: AuthRequest, res) => {
  try {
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

    res.json({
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
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch daily summary' });
  }
});

export default router;

