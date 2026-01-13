/**
 * Authentication API Routes
 * Handles user registration, login, and profile management
 */

import { VercelRequest, VercelResponse } from '@vercel/node';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../../backend/src/utils/prisma';
import { getRouteSegments, matchRoute, jsonResponse, errorResponse, AuthRequest } from '../_utils/helpers';
import { requireAuth } from '../_utils/auth';
import { handleError } from '../_utils/errorHandler';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-key';

// Validation schemas
const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

const updateProfileSchema = z.object({
  name: z.string().optional(),
  unitPreference: z.enum(['metric', 'imperial']).optional(),
  dailyCalorieGoal: z.number().int().positive().optional(),
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const segments = getRouteSegments(req);
    const method = req.method;
    const route = segments.join('/');

    // POST /api/auth/register
    if (method === 'POST' && route === 'register') {
      return await handleRegister(req, res);
    }

    // POST /api/auth/login
    if (method === 'POST' && route === 'login') {
      return await handleLogin(req, res);
    }

    // GET /api/auth/me
    if (method === 'GET' && route === 'me') {
      return await requireAuth(handleGetMe)(req as AuthRequest, res);
    }

    // PUT /api/auth/profile
    if (method === 'PUT' && route === 'profile') {
      return await requireAuth(handleUpdateProfile)(req as AuthRequest, res);
    }

    return errorResponse(res, 404, 'Route not found');
  } catch (error) {
    return handleError(error, res);
  }
}

async function handleRegister(req: VercelRequest, res: VercelResponse) {
  const { email, password, name } = registerSchema.parse(req.body);

  // Check if user already exists
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    return errorResponse(res, 400, 'User already exists');
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, 10);

  // Create user
  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      name,
    },
    select: {
      id: true,
      email: true,
      name: true,
      unitPreference: true,
      dailyCalorieGoal: true,
      createdAt: true,
    },
  });

  // Generate JWT token
  const token = jwt.sign({ userId: user.id }, JWT_SECRET, {
    expiresIn: '7d',
  });

  return jsonResponse(res, 201, { user, token });
}

async function handleLogin(req: VercelRequest, res: VercelResponse) {
  const { email, password } = loginSchema.parse(req.body);

  // Find user
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    return errorResponse(res, 401, 'Invalid credentials');
  }

  // Verify password
  const isValidPassword = await bcrypt.compare(password, user.password);

  if (!isValidPassword) {
    return errorResponse(res, 401, 'Invalid credentials');
  }

  // Generate JWT token
  const token = jwt.sign({ userId: user.id }, JWT_SECRET, {
    expiresIn: '7d',
  });

  return jsonResponse(res, 200, {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      unitPreference: user.unitPreference,
      dailyCalorieGoal: user.dailyCalorieGoal,
      createdAt: user.createdAt,
    },
    token,
  });
}

async function handleGetMe(req: AuthRequest, res: VercelResponse) {
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    select: {
      id: true,
      email: true,
      name: true,
      unitPreference: true,
      dailyCalorieGoal: true,
      createdAt: true,
    },
  });

  if (!user) {
    return errorResponse(res, 404, 'User not found');
  }

  return jsonResponse(res, 200, user);
}

async function handleUpdateProfile(req: AuthRequest, res: VercelResponse) {
  const data = updateProfileSchema.parse(req.body);

  const user = await prisma.user.update({
    where: { id: req.userId },
    data,
    select: {
      id: true,
      email: true,
      name: true,
      unitPreference: true,
      dailyCalorieGoal: true,
      createdAt: true,
    },
  });

  return jsonResponse(res, 200, user);
}
