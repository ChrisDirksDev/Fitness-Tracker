# Fitness Tracker

A comprehensive health and fitness tracking application built with modern web technologies.

## Features

- **User Authentication**: Secure JWT-based authentication
- **Dashboard**: Daily overview with calories, steps, active minutes
- **Workout Tracking**: Log exercises with sets, reps, weight, and notes
- **Nutrition Tracking**: Track meals, macros, and daily calorie goals
- **Progress Tracking**: Weight tracking with Chart.js visualizations
- **Habits**: Daily habit tracking with completion rates
- **Recommendations**: Personalized workout and nutrition recommendations

## Tech Stack

### Backend
- **Vercel Serverless Functions** - API endpoints (deployed on Vercel)
- **Supabase PostgreSQL** - Cloud-hosted relational database
- **Prisma** - Type-safe ORM
- **TypeScript** - Type safety
- **Zod** - Schema validation
- **JWT** - Authentication

### Frontend
- **React** + **TypeScript** - UI framework
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Zustand** - State management
- **Chart.js** - Data visualization
- **React Router** - Routing

## Project Structure

```
Fitness Tracker/
├── api/                     # Vercel serverless functions
│   ├── _utils/              # Shared utilities for API routes
│   ├── auth/                # Authentication endpoints
│   ├── workouts/            # Workout endpoints
│   ├── nutrition/           # Nutrition endpoints
│   ├── progress/            # Progress tracking endpoints
│   ├── habits/              # Habit tracking endpoints
│   ├── recommendations/     # Recommendation endpoints
│   └── health.ts            # Health check endpoint
├── backend/
│   ├── src/
│   │   ├── routes/          # Legacy Express routes (for local dev)
│   │   ├── middleware/      # Auth & error handling
│   │   ├── utils/           # Utilities (Prisma, recommendations)
│   │   └── server.ts        # Express server (local dev only)
│   ├── prisma/
│   │   └── schema.prisma    # Database schema
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable components
│   │   ├── pages/           # Page components
│   │   ├── stores/          # Zustand stores
│   │   ├── lib/             # API client
│   │   └── App.tsx          # Main app component
│   └── package.json
├── vercel.json              # Vercel deployment configuration
└── README.md
```

## Setup Instructions

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- Vercel account (for deployment)
- Supabase account (for database)

### Local Development Setup

#### 1. Supabase Database Setup

1. Create a new project in [Supabase](https://supabase.com)
2. Go to **Project Settings** > **Database**
3. Copy the **Connection Pooling** URL (not the direct connection URL)
   - Format: `postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true`
4. Save this URL for later use

#### 2. Backend Setup (Prisma & Database)

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the backend directory:
```env
# For migrations: Use DIRECT connection URL (port 5432)
DIRECT_URL="postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres"

# For application runtime: Use connection pooling URL (port 6543)
DATABASE_URL="postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1"

JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
```

**Important**: 
- `DIRECT_URL` is used by Prisma migrations (requires direct connection, port 5432)
- `DATABASE_URL` is used by the application at runtime (uses connection pooling, port 6543)
- Get both URLs from Supabase Dashboard > Project Settings > Database

4. Generate Prisma client:
```bash
npm run prisma:generate
```

5. Run database migrations:
```bash
npm run prisma:migrate
```

6. (Optional) Seed the database:
```bash
npm run seed
```

**Note**: The backend folder now only contains Prisma configuration and utilities. API routes are in the `api/` directory and run as Vercel serverless functions.

#### 3. Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the frontend directory (optional, for local dev):
```env
# For local development with Vercel CLI, use:
VITE_API_URL=http://localhost:3000/api
```

4. Start the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:3000`

#### 4. Local Development with Vercel CLI

For local development that matches the production environment:

1. Install Vercel CLI globally:
```bash
npm i -g vercel
```

2. From the project root, run:
```bash
vercel dev
```

This will start a local server that mimics Vercel's serverless environment, with API routes available at `http://localhost:3000/api/*`

### Vercel Deployment

#### 1. Prerequisites
- Vercel CLI installed: `npm i -g vercel`
- Supabase project with database migrations applied

#### 2. Deploy to Vercel

1. Install Vercel CLI (if not already installed):
```bash
npm i -g vercel
```

2. Login to Vercel:
```bash
vercel login
```

3. Deploy the project:
```bash
vercel
```

4. Set environment variables in Vercel Dashboard:
   - Go to your project settings in Vercel
   - Navigate to **Environment Variables**
   - Add the following:
     - `DATABASE_URL`: Your Supabase connection pooling URL (port 6543) - **for application runtime**
     - `DIRECT_URL`: Your Supabase direct connection URL (port 5432) - **for Prisma migrations during build**
     - `JWT_SECRET`: A strong random secret (generate with `openssl rand -base64 32`)
   
   **Note**: Vercel will use `DIRECT_URL` during the build process for Prisma migrations, and `DATABASE_URL` for the running application.

#### 3. Run Database Migrations on Supabase

Before deploying, ensure your database schema is up to date. You have two options:

**Option A: Using Prisma Migrations (requires IP allowlist)**

1. **Enable IP access in Supabase:**
   - Go to Supabase Dashboard > Project Settings > Database
   - Under "Network Restrictions" or "Connection Pooling"
   - Add your current IP address to the allowlist, OR
   - Temporarily disable IP restrictions for migrations

2. **Run migrations:**
```bash
cd backend
# DIRECT_URL should already be set in .env
npm run prisma:migrate deploy
```

**Option B: Using Supabase SQL Editor (if IP restrictions can't be changed)**

1. Generate the migration SQL:
```bash
cd backend
npm run prisma:migrate dev --create-only --name init
# This creates migration files without applying them
```

2. Copy the SQL from the migration file in `backend/prisma/migrations/`

3. Go to Supabase Dashboard > SQL Editor

4. Paste and run the SQL statements

5. Mark the migration as applied:
```bash
npx prisma migrate resolve --applied <migration-name>
```

**Note**: 
- Migrations use `DIRECT_URL` (port 5432) for direct connection
- Application uses `DATABASE_URL` (port 6543) for connection pooling
- If direct connection is blocked, use Option B or configure IP allowlist

#### 4. Important Notes for Vercel Deployment

- **Connection Pooling**: Always use Supabase's connection pooling URL (port 6543) for serverless functions
- **Environment Variables**: Must be set in Vercel dashboard for production
- **Build Process**: Vercel automatically runs Prisma generation during build (configured in `vercel.json`)
- **API Routes**: All API routes are served from `/api/*` and are automatically detected from the `api/` directory
- **Frontend**: The frontend is built and served as static files, with API routes handled by serverless functions

#### 5. Local Testing with Vercel Dev

You can test the serverless functions locally:

```bash
vercel dev
```

This will start a local server that mimics Vercel's serverless environment.

## Database Schema

The application uses the following main models:

- **User**: Authentication and profile information
- **Workout**: Workout sessions with exercises
- **Exercise**: Individual exercises within workouts
- **Food**: Food database with nutritional information
- **Meal**: Meal entries linking users to foods
- **ProgressEntry**: Weight and body metrics tracking
- **Habit**: Daily habits
- **HabitCompletion**: Habit completion tracking

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (protected)
- `PUT /api/auth/profile` - Update user profile (protected)

### Workouts
- `GET /api/workouts` - Get all workouts (protected)
- `GET /api/workouts/:id` - Get specific workout (protected)
- `POST /api/workouts` - Create workout (protected)
- `PUT /api/workouts/:id` - Update workout (protected)
- `DELETE /api/workouts/:id` - Delete workout (protected)
- `POST /api/workouts/:id/exercises` - Add exercise to workout (protected)

### Nutrition
- `GET /api/nutrition/foods` - Search foods
- `POST /api/nutrition/foods` - Create custom food (protected)
- `GET /api/nutrition/meals` - Get meals (protected)
- `POST /api/nutrition/meals` - Log meal (protected)
- `GET /api/nutrition/daily-summary` - Get daily nutrition summary (protected)

### Progress
- `GET /api/progress` - Get progress entries (protected)
- `POST /api/progress` - Create progress entry (protected)
- `PUT /api/progress/:id` - Update progress entry (protected)
- `DELETE /api/progress/:id` - Delete progress entry (protected)
- `GET /api/progress/stats/weight` - Get weight statistics (protected)

### Habits
- `GET /api/habits` - Get all habits (protected)
- `POST /api/habits` - Create habit (protected)
- `PUT /api/habits/:id` - Update habit (protected)
- `DELETE /api/habits/:id` - Delete habit (protected)
- `POST /api/habits/:id/complete` - Toggle habit completion (protected)

## Development

### Running in Development Mode

**Recommended: Use Vercel CLI for local development** (matches production environment):
```bash
vercel dev
```

This runs both frontend and API routes locally.

**Alternative: Separate frontend/backend development**

Frontend only:
```bash
cd frontend
npm run dev
```

For API routes, use Vercel CLI from project root:
```bash
vercel dev
```

### Building for Production

The project is configured for Vercel deployment. The build process is handled automatically by Vercel:

1. **Backend**: Prisma client is generated and TypeScript is compiled during build
2. **Frontend**: Vite builds the React app to `frontend/dist`
3. **API Routes**: Serverless functions in `api/` are automatically detected and deployed

For manual builds (testing):

Backend:
```bash
cd backend
npm run build
```

Frontend:
```bash
cd frontend
npm run build
```

### Deployment Architecture

- **Frontend**: Static files served from Vercel CDN
- **API**: Serverless functions in `api/` directory (Node.js runtime)
- **Database**: Supabase PostgreSQL with connection pooling
- **Routing**: Vercel handles routing - API routes go to serverless functions, all other routes serve the React app

## Features in Detail

### Workout Tracking
- Log exercises with sets, reps, weight, and rest time
- Add workout notes and track duration
- Calculate estimated calories burned
- View workout history

### Nutrition Tracking
- Search food database
- Log meals with quantity
- Track daily macros (protein, carbs, fat)
- Monitor daily calorie goals
- View nutrition by meal type

### Progress Tracking
- Track weight over time
- Visualize progress with Chart.js
- Calculate weight change
- Track body fat and muscle mass

### Habits
- Create custom habits
- Track daily completions
- View 30-day completion rates
- Color-coded habit tracking

## Notes

- All API routes except `/api/auth/register` and `/api/auth/login` require authentication
- JWT tokens are stored in localStorage on the frontend
- The food database can be extended through the API
- Unit preferences (metric/imperial) are stored per user
- Chart.js is used for weight progress visualization

## Vercel & Supabase Configuration

### Environment Variables

**Required for Production (set in Vercel Dashboard):**
- `DATABASE_URL`: Supabase connection pooling URL (port 6543) - used by application at runtime
- `DIRECT_URL`: Supabase direct connection URL (port 5432) - used by Prisma migrations during build
- `JWT_SECRET`: Strong random secret for JWT signing

**Optional:**
- `VITE_API_URL`: Frontend API URL (defaults to `/api` in production)

### Supabase Connection Pooling

This app uses Supabase's connection pooling feature, which is essential for serverless functions:

1. **Why Connection Pooling?**
   - Serverless functions create new database connections on each invocation
   - Without pooling, you'll quickly exhaust database connections
   - Supabase's pooler (PgBouncer) manages connection reuse

2. **Connection URLs:**
   - **For Application Runtime** (`DATABASE_URL`): Connection pooling URL
     ```
     postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1
     ```
   - **For Migrations** (`DIRECT_URL`): Direct connection URL
     ```
     postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres
     ```

3. **Getting the URLs:**
   - Supabase Dashboard > Project Settings > Database
   - **Connection Pooling** tab: Use for `DATABASE_URL` (port 6543)
   - **Connection String** tab: Use for `DIRECT_URL` (port 5432)
   - Both URLs are needed: pooling for runtime, direct for migrations

### Troubleshooting

**Database Connection Issues:**
- **For migrations**: Use `DIRECT_URL` with direct connection (port 5432)
- **For application**: Use `DATABASE_URL` with connection pooling (port 6543)
- Check that `pgbouncer=true` is in the `DATABASE_URL` connection string
- Verify both environment variables are set in Vercel dashboard
- Ensure you're using the correct port for each URL (5432 for direct, 6543 for pooling)

**Build Failures:**
- Ensure Prisma client is generated: `cd backend && npm run prisma:generate`
- Check that all dependencies are installed
- Verify TypeScript compilation succeeds

**API Routes Not Working:**
- Ensure files in `api/` directory follow Vercel's naming conventions
- Check that `vercel.json` is properly configured
- Verify environment variables are accessible to serverless functions

## License

This project is a portfolio project for demonstration purposes.

