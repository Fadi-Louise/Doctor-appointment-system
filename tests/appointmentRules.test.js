const test = require('node:test');
const assert = require('node:assert/strict');
const { canTransition, toSlot, PATIENT_ALLOWED_STATUSES, ACTIVE_STATUSES } = require('../utils/appointmentRules');

test('allows the forward status path', () => {
  assert.equal(canTransition('pending', 'scheduled'), true);
  assert.equal(canTransition('scheduled', 'completed'), true);
});

test('allows cancel from pending or scheduled', () => {
  assert.equal(canTransition('pending', 'canceled'), true);
  assert.equal(canTransition('scheduled', 'canceled'), true);
});

test('blocks moving backwards or out of a final status', () => {
  assert.equal(canTransition('completed', 'pending'), false);
  assert.equal(canTransition('canceled', 'scheduled'), false);
  assert.equal(canTransition('pending', 'completed'), false);
});

test('patients may only set canceled', () => {
  assert.deepEqual(PATIENT_ALLOWED_STATUSES, ['canceled']);
});

test('canceled and completed do not hold a doctor slot', () => {
  assert.deepEqual(ACTIVE_STATUSES, ['pending', 'scheduled']);
});

test('toSlot drops milliseconds so equal times compare equal', () => {
  const withMs = toSlot('2030-01-01T10:00:00.750Z');
  const withoutMs = toSlot('2030-01-01T10:00:00.000Z');
  assert.equal(withMs.getTime(), withoutMs.getTime());
});
