// Creates the demo accounts (admin/faculty/student @frams.edu). Refuses to run
// unless FRAMS_SEED_DEMO=true, and never resets passwords of existing accounts
// (the previous version silently reset admin@frams.edu to admin@123).
const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.join(__dirname, '.env') });

const { seedDemoAccounts } = require('./lib/demo');

if (process.env.NODE_ENV === 'production' || process.env.FRAMS_SEED_DEMO !== 'true') {
  console.error('Refusing to seed: set FRAMS_SEED_DEMO=true to create demo accounts with random credentials in an isolated local database.');
  process.exit(1);
}

// Refuse accidental seeding of shared or remote databases.
const uri = process.env.MONGO_URI || '';
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/frams_demo$/.test(uri)) {
  console.error('Seed only the isolated local frams_demo database (loopback URI).');
  process.exit(1);
}

mongoose.connect(uri)
  .then(seedDemoAccounts)
  .then((created) => {
    if (!created.length) console.log('No new accounts were needed. Existing passwords were not changed.');
    for (const account of created) console.log(`${account.email}: ${account.password}`);
    if (created.length) console.log('These credentials are printed once. Keep them private.');
  })
  .then(() => mongoose.disconnect())
  .catch((err) => {
    console.error('Seeding failed:', err.message);
    process.exit(1);
  });
