/**
 * Recommendations Routes
 * Provides personalized recommendations based on user data
 */

import express from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { getWorkoutRecommendations, getNutritionRecommendations } from '../utils/recommendations';

const router = express.Router();

/**
 * GET /api/recommendations/workouts
 * Get workout recommendations based on past workouts
 */
router.get('/workouts', authenticate, async (req: AuthRequest, res) => {
  try {
    const recommendations = await getWorkoutRecommendations(req.userId!);
    res.json(recommendations);
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate workout recommendations' });
  }
});

/**
 * GET /api/recommendations/nutrition
 * Get nutrition recommendations for today
 */
router.get('/nutrition', authenticate, async (req: AuthRequest, res) => {
  try {
    const { targetCalories } = req.query;
    const recommendations = await getNutritionRecommendations(
      req.userId!,
      targetCalories ? parseInt(targetCalories as string) : undefined
    );
    res.json(recommendations);
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate nutrition recommendations' });
  }
});

export default router;

