/**
 * Database Seed Script
 * Populates the database with sample food data
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const sampleFoods = [
  {
    name: 'Chicken Breast',
    calories: 165,
    protein: 31,
    carbs: 0,
    fat: 3.6,
    fiber: 0,
    servingSize: 100,
  },
  {
    name: 'Brown Rice',
    calories: 111,
    protein: 2.6,
    carbs: 23,
    fat: 0.9,
    fiber: 1.8,
    servingSize: 100,
  },
  {
    name: 'Salmon',
    calories: 208,
    protein: 20,
    carbs: 0,
    fat: 12,
    fiber: 0,
    servingSize: 100,
  },
  {
    name: 'Broccoli',
    calories: 34,
    protein: 2.8,
    carbs: 7,
    fat: 0.4,
    fiber: 2.6,
    servingSize: 100,
  },
  {
    name: 'Eggs',
    calories: 155,
    protein: 13,
    carbs: 1.1,
    fat: 11,
    fiber: 0,
    servingSize: 100,
  },
  {
    name: 'Oatmeal',
    calories: 68,
    protein: 2.4,
    carbs: 12,
    fat: 1.4,
    fiber: 1.7,
    servingSize: 100,
  },
  {
    name: 'Banana',
    calories: 89,
    protein: 1.1,
    carbs: 23,
    fat: 0.3,
    fiber: 2.6,
    servingSize: 100,
  },
  {
    name: 'Greek Yogurt',
    calories: 59,
    protein: 10,
    carbs: 3.6,
    fat: 0.4,
    fiber: 0,
    servingSize: 100,
  },
  {
    name: 'Sweet Potato',
    calories: 86,
    protein: 1.6,
    carbs: 20,
    fat: 0.1,
    fiber: 3,
    servingSize: 100,
  },
  {
    name: 'Almonds',
    calories: 579,
    protein: 21,
    carbs: 22,
    fat: 50,
    fiber: 12,
    servingSize: 100,
  },
];

async function main() {
  console.log('🌱 Seeding database...');

  // Clear existing foods (optional - comment out if you want to keep existing data)
  // await prisma.food.deleteMany({});

  // Create sample foods
  for (const food of sampleFoods) {
    const existing = await prisma.food.findFirst({
      where: { name: food.name },
    });

    if (!existing) {
      await prisma.food.create({
        data: food,
      });
      console.log(`✅ Created food: ${food.name}`);
    } else {
      console.log(`⏭️  Skipped existing food: ${food.name}`);
    }
  }

  console.log('✨ Seeding completed!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

