// Exercise the verification decision with stubbed storage and synthetic vectors.
const test = require('node:test');
const assert = require('node:assert/strict');
const { verify } = require('../controllers/verifyController');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const AuditEvent = require('../models/AuditEvent');

const student = '000000000000000000000001';
const faculty = '000000000000000000000002';
const signals = { frames: 10, blinkCount: 2, movementScore: 12, scanTimeMs: 2500, faceCount: 1 };
const vector = Array.from({ length: 128 }, (_, i) => Math.sin(i) * 0.1);
const response = () => ({
  code: 200,
  status(code) { this.code = code; return this; },
  json(data) { this.data = data; return this; },
});
const request = (body) => ({ body, user: { _id: faculty, role: 'faculty', name: 'Synthetic Faculty' }, headers: {} });

test('verification requires consent and an explicit student before accessing storage', async (t) => {
  const query = t.mock.method(User, 'findOne', () => { throw new Error('unexpected lookup'); });
  await assert.rejects(verify(request({ descriptor: vector, signals, consent: true }), response()), { status: 400 });
  await assert.rejects(verify(request({ userId: student, descriptor: vector, signals }), response()), { status: 400 });
  assert.equal(query.mock.callCount(), 0);
});

test('verification compares only the selected template and never records a mismatch', async (t) => {
  const query = t.mock.method(User, 'findOne', () => ({ select: async () => ({ _id: student, faceDescriptor: vector }) }));
  const roster = t.mock.method(User, 'find', () => { throw new Error('roster search must never run'); });
  const create = t.mock.method(Attendance, 'create', () => { throw new Error('mismatch must never record attendance'); });
  t.mock.method(AuditEvent, 'create', async () => {});
  const res = response();
  await verify(request({ userId: student, consent: true, descriptor: vector.map((v, i) => i ? v : v + 1), signals }), res);
  assert.equal(res.data.decision, 'no_match');
  assert.deepEqual(query.mock.calls[0].arguments[0], { _id: student, role: 'student', faceEnrolledAt: { $ne: null } });
  assert.equal(res.data.user, undefined);
  assert.equal(roster.mock.callCount(), 0);
  assert.equal(create.mock.callCount(), 0);
});
