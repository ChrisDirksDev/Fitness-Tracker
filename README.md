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
- **Node.js** + **Express** - RESTful API server
- **PostgreSQL** - Relational database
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
├── backend/
│   ├── src/
│   │   ├── routes/          # API route handlers
│   │   ├── middleware/      # Auth & error handling
│   │   ├── utils/           # Utilities (Prisma, recommendations)
│   │   └── server.ts        # Express server entry point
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
└── README.md
```

## Setup Instructions

### Prerequisites
- Node.js (v18 or higher)
- PostgreSQL (v14 or higher)
- npm or yarn

### Backend Setup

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
DATABASE_URL="postgresql://user:password@localhost:5432/fitness_tracker?schema=public"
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

6. (Optional) Seed the database with sample foods:
You can add sample food data manually or through the API.

7. Start the development server:
```bash
npm run dev
```

The backend API will be available at `http://localhost:5000`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the frontend directory (optional):
```env
VITE_API_URL=http://localhost:5000/api
```

4. Start the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:3000`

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

Backend:
```bash
cd backend
npm run build
npm start
```

Frontend:
```bash
cd frontend
npm run build
```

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

## License

This project is a portfolio project for demonstration purposes.

