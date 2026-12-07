const test = require('node:test');
const assert = require('node:assert/strict');
const { reportRange, ageOn } = require('../utils/report');
const { passedSlots, nextOpenDate } = require('../utils/availability');

test('a week runs Monday to Sunday', () => {
  const range = reportRange('week', '2026-12-12'); // a Saturday
  assert.equal(range.from, '2026-12-07');
  assert.equal(range.to, '2026-12-13');
});

test('a Sunday belongs to the week that started the Monday before', () => {
  assert.equal(reportRange('week', '2026-12-13').from, '2026-12-07');
});

test('a month covers its first to last day', () => {
  const range = reportRange('month', '2026-02-10');
  assert.equal(range.from, '2026-02-01');
  assert.equal(range.to, '2026-02-28');
});

test('rejects an unknown period or an impossible date', () => {
  assert.equal(reportRange('year', '2026-01-01'), null);
  assert.equal(reportRange('day', '2026-02-31'), null);
  assert.equal(reportRange('day', undefined), null);
});

test('age counts whole years', () => {
  assert.equal(ageOn('1990-05-15', new Date(2026, 4, 14)), 35);
  assert.equal(ageOn('1990-05-15', new Date(2026, 4, 15)), 36);
  assert.equal(ageOn(null, new Date()), null);
});

test('slots earlier than now are reported as passed', () => {
  const now = new Date(2026, 11, 12, 10, 15);
  assert.deepEqual(passedSlots(['09:00', '10:00', '10:30'], '2026-12-12', now), ['09:00', '10:00']);
  assert.deepEqual(passedSlots(['09:00'], '2026-12-13', now), []);
});

test('finds the next day that still has a free slot', () => {
  const windows = [1, 2, 3, 4, 5].map((weekday) => ({ weekday, start_time: '09:00', end_time: '10:00', slot_minutes: 30 }));
  const now = new Date(2026, 11, 11, 12, 0); // Friday
  assert.equal(nextOpenDate(windows, {}, '2026-12-11', now), '2026-12-14');
  assert.equal(nextOpenDate(windows, { '2026-12-14': ['09:00', '09:30'] }, '2026-12-11', now), '2026-12-15');
  assert.equal(nextOpenDate([], {}, '2026-12-11', now), null);
});
