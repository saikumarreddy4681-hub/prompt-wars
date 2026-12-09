const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let memoryServer = null;
let connectionMode = 'uninitialized';

const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI?.trim();
  const useMemoryDb = process.env.USE_MEMORY_DB === 'true' || !mongoUri;

  try {
    if (!useMemoryDb && mongoUri) {
      await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 5000,
      });
      connectionMode = 'mongodb-atlas-or-external';
      console.log(`MongoDB connected: ${mongoose.connection.host}`);
      return { mode: connectionMode };
    }
  } catch (err) {
    console.warn(`External MongoDB connection failed (${err.message}). Falling back to in-memory MongoDB for local demo...`);
  }

  memoryServer = await MongoMemoryServer.create();
  const memUri = memoryServer.getUri();
  await mongoose.connect(memUri);
  connectionMode = 'mongodb-memory-server';
  console.log(`MongoDB Memory Server connected at ${memUri}`);
  return { mode: connectionMode };
};

const disconnectDB = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};

const getConnectionMode = () => connectionMode;

module.exports = { connectDB, disconnectDB, getConnectionMode };
