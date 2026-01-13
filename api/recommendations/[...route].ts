/**
 * Recommendations API Routes
 * Provides personalized recommendations based on user data
 */

import { VercelRequest, VercelResponse } from '@vercel/node';
import { getRouteSegments, jsonResponse, errorResponse, AuthRequest } from '../_utils/helpers';
import { requireAuth } from '../_utils/auth';
import { handleError } from '../_utils/errorHandler';
import { getWorkoutRecommendations, getNutritionRecommendations } from '../../backend/src/utils/recommendations';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const segments = getRouteSegments(req);
    const method = req.method;
    const route = segments.join('/');

    // GET /api/recommendations/workouts
    if (method === 'GET' && route === 'workouts') {
      return await requireAuth(handleGetWorkoutRecommendations)(req as AuthRequest, res);
    }

    // GET /api/recommendations/nutrition
    if (method === 'GET' && route === 'nutrition') {
      return await requireAuth(handleGetNutritionRecommendations)(req as AuthRequest, res);
    }

    return errorResponse(res, 404, 'Route not found');
  } catch (error) {
    return handleError(error, res);
  }
}

async function handleGetWorkoutRecommendations(req: AuthRequest, res: VercelResponse) {
  const recommendations = await getWorkoutRecommendations(req.userId!);
  return jsonResponse(res, 200, recommendations);
}

async function handleGetNutritionRecommendations(req: AuthRequest, res: VercelResponse) {
  const { targetCalories } = req.query;
  const recommendations = await getNutritionRecommendations(
    req.userId!,
    targetCalories ? parseInt(targetCalories as string) : undefined
  );
  return jsonResponse(res, 200, recommendations);
}
