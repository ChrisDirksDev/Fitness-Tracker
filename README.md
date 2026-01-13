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

#### 2. Backend Setup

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
# Use Supabase connection pooling URL
DATABASE_URL="postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1"
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
PORT=5000
```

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

7. Start the development server:
```bash
npm run dev
```

The backend API will be available at `http://localhost:5000`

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
VITE_API_URL=http://localhost:5000/api
```

4. Start the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:3000`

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
     - `DATABASE_URL`: Your Supabase connection pooling URL
     - `JWT_SECRET`: A strong random secret (generate with `openssl rand -base64 32`)

#### 3. Run Database Migrations on Supabase

Before deploying, ensure your database schema is up to date:

```bash
cd backend
# Set DATABASE_URL in your environment
export DATABASE_URL="your-supabase-connection-pooling-url"
npm run prisma:migrate deploy
```

Or use Supabase's migration tools in their dashboard.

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

Backend:
```bash
cd backend
npm run dev
```

Frontend:
```bash
cd frontend
npm run dev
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
- `DATABASE_URL`: Supabase connection pooling URL (port 6543)
- `JWT_SECRET`: Strong random secret for JWT signing

**Optional:**
- `VITE_API_URL`: Frontend API URL (defaults to `/api` in production)

### Supabase Connection Pooling

This app uses Supabase's connection pooling feature, which is essential for serverless functions:

1. **Why Connection Pooling?**
   - Serverless functions create new database connections on each invocation
   - Without pooling, you'll quickly exhaust database connections
   - Supabase's pooler (PgBouncer) manages connection reuse

2. **Connection URL Format:**
   ```
   postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1
   ```

3. **Getting the URL:**
   - Supabase Dashboard > Project Settings > Database
   - Use the "Connection Pooling" URL (not the direct connection URL)
   - Port should be **6543** (pooler) not **5432** (direct)

### Troubleshooting

**Database Connection Issues:**
- Ensure you're using the connection pooling URL (port 6543)
- Check that `pgbouncer=true` is in the connection string
- Verify environment variables are set in Vercel dashboard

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

