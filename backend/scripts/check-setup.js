/**
 * Setup Diagnostic Script
 * Checks if the backend is properly configured
 */

const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

const prisma = new PrismaClient();

async function checkSetup() {
  console.log('🔍 Checking Fitness Tracker Backend Setup...\n');

  // Check environment variables
  console.log('1. Environment Variables:');
  if (process.env.DATABASE_URL) {
    console.log('   ✅ DATABASE_URL is set');
    // Mask password in output
    const maskedUrl = process.env.DATABASE_URL.replace(/:[^:@]+@/, ':****@');
    console.log(`   📝 ${maskedUrl}`);
  } else {
    console.log('   ❌ DATABASE_URL is not set');
    console.log('   💡 Create a .env file with DATABASE_URL');
  }

  if (process.env.JWT_SECRET) {
    console.log('   ✅ JWT_SECRET is set');
  } else {
    console.log('   ⚠️  JWT_SECRET is not set (using fallback)');
  }

  // Check database connection
  console.log('\n2. Database Connection:');
  try {
    await prisma.$connect();
    console.log('   ✅ Successfully connected to database');
    
    // Check if tables exist
    const tables = await prisma.$queryRaw`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `;
    console.log(`   📊 Found ${tables.length} tables in database`);
    
    if (tables.length === 0) {
      console.log('   ⚠️  No tables found. Run: npm run prisma:migrate');
    }
  } catch (error) {
    console.log('   ❌ Failed to connect to database');
    console.log(`   💥 Error: ${error.message}`);
    console.log('\n   Common fixes:');
    console.log('   - Check DATABASE_URL in .env file');
    console.log('   - Ensure PostgreSQL is running');
    console.log('   - Verify database exists');
    console.log('   - Check username/password');
  }

  // Check Prisma Client
  console.log('\n3. Prisma Client:');
  try {
    const userCount = await prisma.user.count();
    console.log(`   ✅ Prisma Client is working`);
    console.log(`   📊 Users in database: ${userCount}`);
  } catch (error) {
    console.log('   ❌ Prisma Client error');
    console.log(`   💥 Error: ${error.message}`);
    console.log('\n   Try running: npm run prisma:generate');
  }

  console.log('\n✨ Diagnostic complete!\n');
  
  await prisma.$disconnect();
}

checkSetup().catch((error) => {
  console.error('❌ Diagnostic failed:', error);
  process.exit(1);
});

