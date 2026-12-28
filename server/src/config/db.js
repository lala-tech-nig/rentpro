const mongoose = require('mongoose');
const env = require('./env');

mongoose.set('strictQuery', true);

async function connectDB() {
  const opts = {
    maxPoolSize: 50,
    minPoolSize: 5,
    serverSelectionTimeoutMS: 8000,
    socketTimeoutMS: 45000,
  };
  await mongoose.connect(env.mongoUri, opts);
  console.log(`[DB] Connected to MongoDB: ${mongoose.connection.name}`);

  // Drop legacy parallel-array index if an earlier deploy created it on an empty collection
  try {
    const usersCol = mongoose.connection.collection('users');
    const indexes = await usersCol.indexes();
    for (const idx of indexes) {
      if (idx.key && idx.key['agentCoverage.states'] && idx.key['agentCoverage.cities']) {
        await usersCol.dropIndex(idx.name);
        console.log(`[DB] Dropped legacy parallel-array index: ${idx.name}`);
      }
    }
  } catch (_err) {
    // Collection may not exist yet on first boot
  }
}

async function disconnectDB() {
  await mongoose.connection.close();
}

module.exports = { connectDB, disconnectDB };
