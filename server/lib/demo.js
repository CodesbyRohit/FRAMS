const { randomBytes } = require('node:crypto');
const User = require('../models/User');

// Demo users are isolated local fixtures. Creation never resets an existing account.
const DEMO_ACCOUNTS = ['admin', 'faculty', 'student'].map(role => ({
  role,
  name: 'Demo ' + role[0].toUpperCase() + role.slice(1),
  email: role + '@frams.edu',
}));

const seedDemoAccounts = async () => {
  const created = [];
  for (const a of DEMO_ACCOUNTS) {
    if (!(await User.exists({ email: a.email }))) {
      const password = randomBytes(18).toString('base64url');
      await User.create({ ...a, username: `demo_${a.role}`, password });
      created.push({ email: a.email, password });
    }
  }
  return created;
};

// Reject databases where credentials from historical demo builds still work.
const assertNoDefaultPasswords = async () => {
  for (const a of DEMO_ACCOUNTS) {
    const user = await User.findOne({ email: a.email });
    if (user && (await user.matchPassword(a.role + '@' + 123))) {
      throw new Error('Known demo credentials remain in this database. Reset or remove the demo accounts before startup.');
    }
  }
};

module.exports = { DEMO_ACCOUNTS, seedDemoAccounts, assertNoDefaultPasswords };
