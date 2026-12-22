const test = require('node:test');
const assert = require('node:assert/strict');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const AuditEvent = require('../models/AuditEvent');
const { withdrawMyBiometrics } = require('../controllers/userController');
const { seedDemoAccounts, assertNoDefaultPasswords } = require('../lib/demo');

const id = '000000000000000000000001';
const response = () => ({
  headers: {},
  set(key, value) { this.headers[key] = value; return this; },
  json(data) { this.data = data; return this; }
});

test('withdrawal requires explicit confirmation and cannot select someone else', async t => {
  const write = t.mock.method(User, 'updateOne', async () => ({ matchedCount: 1 }));
  const audit = t.mock.method(AuditEvent, 'create', async () => {});
  const attendance = t.mock.method(Attendance, 'deleteMany', () => { throw Error('Attendance must remain'); });
  const req = { user: { _id: id, role: 'student' }, body: { userId: 'other' } };
  await assert.rejects(withdrawMyBiometrics(req, response()), { status: 400 });
  assert.equal(write.mock.callCount(), 0);
  const res = response();
  await withdrawMyBiometrics({ ...req, body: { ...req.body, confirm: true } }, res);
  assert.deepEqual(write.mock.calls[0].arguments[0], { _id: id });
  assert.deepEqual(Object.keys(write.mock.calls[0].arguments[1].$unset).sort(),
    ['behaviorProfile', 'faceDescriptor', 'faceEnrolledAt', 'faceImage', 'riskProfile']);
  assert.equal(attendance.mock.callCount(), 0);
  assert.equal(audit.mock.calls[0].arguments[0].targetId, id);
  assert.equal(res.data.faceEnrolled, false);
  assert.equal(res.headers['Cache-Control'], 'no-store');
});

test('local seeder creates random independent credentials without altering existing accounts', async t => {
  t.mock.method(User, 'exists', async ({ email }) => email.startsWith('admin'));
  const create = t.mock.method(User, 'create', async () => {});
  const users = await seedDemoAccounts();
  assert.equal(users.length, 2);
  assert.equal(create.mock.callCount(), 2);
  assert.notEqual(users[0].password, users[1].password);
  for (const u of users) {
    assert(u.password.length >= 24);
    assert(!u.email.startsWith('admin'));
  }
});

test('startup rejects a legacy demo password before serving a database', async t => {
  t.mock.method(User, 'findOne', async () => ({ matchPassword: async () => true }));
  await assert.rejects(assertNoDefaultPasswords(), /Known demo credentials/);
});
