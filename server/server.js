const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '.env') });

const connectDB = require('./config/db');
const { createApp } = require('./app');
const { assertNoDefaultPasswords } = require('./lib/demo');

const start = async () => {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    console.error('JWT_SECRET must be set to a random value of at least 32 characters. See server/.env.example.');
    process.exit(1);
  }
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI is not set. See server/.env.example.');
    process.exit(1);
  }

  if (process.env.NODE_ENV === 'production' && process.env.FRAMS_SEED_DEMO === 'true') {
    throw new Error('Demo account seeding is disabled in production');
  }
  await connectDB();

  await assertNoDefaultPasswords();
  if (process.env.FRAMS_SEED_DEMO === 'true') {
    console.warn('[DEMO] Synthetic demo mode. Run the explicit seed command to create accounts.');
  }

  const PORT = process.env.PORT || 5000;
  createApp().listen(PORT, () => {
    console.log(`FRAMS API listening on port ${PORT} (${process.env.NODE_ENV || 'development'})`);
  });
};

start().catch((err) => {
  console.error('Failed to start:', err.message);
  process.exit(1);
});
