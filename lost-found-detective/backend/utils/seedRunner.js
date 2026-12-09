require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const { seedDatabase } = require('./seedData');

const run = async () => {
  await connectDB();
  await seedDatabase();
  await disconnectDB();
  process.exit(0);
};

run().catch((err) => {
  console.error('Seed runner error:', err);
  process.exit(1);
});
