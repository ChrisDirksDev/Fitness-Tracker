/**
 * Recommendation Utilities
 * Provides personalized workout and nutrition recommendations based on user data
 */

import { prisma } from './prisma';

/**
 * Calculate estimated 1RM (One Rep Max) using Epley formula
 * 1RM = weight × (1 + reps / 30)
 */
export function calculate1RM(weight: number, reps: number): number {
  return weight * (1 + reps / 30);
}

/**
 * Get workout recommendations based on past workouts
 */
export async function getWorkoutRecommendations(userId: string) {
  try {
    // Get user's recent workouts
    const recentWorkouts = await prisma.workout.findMany({
      where: { userId },
      include: {
        exercises: true,
      },
      orderBy: { date: 'desc' },
      take: 10,
    });

    if (recentWorkouts.length === 0) {
      return {
        suggestedExercises: [],
        message: 'Start logging workouts to get personalized recommendations!',
      };
    }

    // Analyze exercise frequency
    const exerciseFrequency: Record<string, number> = {};
    const exercisePRs: Record<string, { weight: number; reps: number; date: Date }> = {};

    recentWorkouts.forEach(workout => {
      workout.exercises.forEach(exercise => {
        exerciseFrequency[exercise.name] = (exerciseFrequency[exercise.name] || 0) + 1;
        
        // Track PRs (personal records)
        if (exercise.weight) {
          const current1RM = calculate1RM(exercise.weight, exercise.reps);
          const existing = exercisePRs[exercise.name];
          
          if (!existing || calculate1RM(existing.weight, existing.reps) < current1RM) {
            exercisePRs[exercise.name] = {
              weight: exercise.weight,
              reps: exercise.reps,
              date: workout.date,
            };
          }
        }
      });
    });

    // Suggest exercises that haven't been done recently
    const allExercises = Object.keys(exerciseFrequency);
    const suggestedExercises = allExercises
      .sort((a, b) => exerciseFrequency[b] - exerciseFrequency[a])
      .slice(0, 5)
      .map(name => ({
        name,
        frequency: exerciseFrequency[name],
        pr: exercisePRs[name] ? {
          weight: exercisePRs[name].weight,
          reps: exercisePRs[name].reps,
          estimated1RM: calculate1RM(exercisePRs[name].weight, exercisePRs[name].reps),
          date: exercisePRs[name].date,
        } : null,
      }));

    return {
      suggestedExercises,
      message: 'Based on your workout history',
    };
  } catch (error) {
    console.error('Error generating workout recommendations:', error);
    return {
      suggestedExercises: [],
      message: 'Unable to generate recommendations',
    };
  }
}

/**
 * Calculate estimated daily calorie goal based on user stats
 * Uses Mifflin-St Jeor equation for BMR estimation
 */
export function calculateCalorieGoal(
  weight: number, // in kg
  height: number, // in cm
  age: number,
  gender: 'male' | 'female',
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active'
): number {
  // BMR calculation (Mifflin-St Jeor)
  let bmr: number;
  if (gender === 'male') {
    bmr = 10 * weight + 6.25 * height - 5 * age + 5;
  } else {
    bmr = 10 * weight + 6.25 * height - 5 * age - 161;
  }

  // Activity multipliers
  const activityMultipliers = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9,
  };

  const tdee = bmr * activityMultipliers[activityLevel];
  
  // Return maintenance calories (can be adjusted for weight loss/gain)
  return Math.round(tdee);
}

/**
 * Get nutrition recommendations based on daily intake
 */
export async function getNutritionRecommendations(userId: string, targetCalories?: number) {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Get today's meals
    const meals = await prisma.meal.findMany({
      where: {
        userId,
        date: {
          gte: today,
          lt: tomorrow,
        },
      },
      include: {
        food: true,
      },
    });

    // Calculate current intake
    let currentCalories = 0;
    let currentProtein = 0;
    let currentCarbs = 0;
    let currentFat = 0;

    meals.forEach(meal => {
      const ratio = meal.quantity / meal.food.servingSize;
      currentCalories += meal.food.calories * ratio;
      currentProtein += meal.food.protein * ratio;
      currentCarbs += meal.food.carbs * ratio;
      currentFat += meal.food.fat * ratio;
    });

    // Get user's calorie goal
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { dailyCalorieGoal: true },
    });

    const goalCalories = targetCalories || user?.dailyCalorieGoal || 2000;
    
    // Standard macro ratios (can be customized)
    const proteinRatio = 0.3; // 30% protein
    const carbRatio = 0.4;    // 40% carbs
    const fatRatio = 0.3;      // 30% fat

    const goalProtein = (goalCalories * proteinRatio) / 4; // 4 cal per gram
    const goalCarbs = (goalCalories * carbRatio) / 4;      // 4 cal per gram
    const goalFat = (goalCalories * fatRatio) / 9;         // 9 cal per gram

    const recommendations = {
      calories: {
        current: Math.round(currentCalories),
        goal: goalCalories,
        remaining: Math.max(0, goalCalories - Math.round(currentCalories)),
        percentage: Math.round((currentCalories / goalCalories) * 100),
      },
      protein: {
        current: Math.round(currentProtein * 10) / 10,
        goal: Math.round(goalProtein * 10) / 10,
        remaining: Math.max(0, Math.round((goalProtein - currentProtein) * 10) / 10),
        percentage: Math.round((currentProtein / goalProtein) * 100),
      },
      carbs: {
        current: Math.round(currentCarbs * 10) / 10,
        goal: Math.round(goalCarbs * 10) / 10,
        remaining: Math.max(0, Math.round((goalCarbs - currentCarbs) * 10) / 10),
        percentage: Math.round((currentCarbs / goalCarbs) * 100),
      },
      fat: {
        current: Math.round(currentFat * 10) / 10,
        goal: Math.round(goalFat * 10) / 10,
        remaining: Math.max(0, Math.round((goalFat - currentFat) * 10) / 10),
        percentage: Math.round((currentFat / goalFat) * 100),
      },
    };

    return recommendations;
  } catch (error) {
    console.error('Error generating nutrition recommendations:', error);
    return null;
  }
}

