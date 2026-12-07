const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeWindows, slotsForWeekday, weekdayOf, isOpenSlot } = require('../utils/availability');

const win = (weekday, start_time, end_time, slot_minutes = 30) => ({ weekday, start_time, end_time, slot_minutes });

test('slots are generated from each opening period and only fit whole visits', () => {
  const windows = [win(1, '09:00', '10:30'), win(1, '14:00', '14:45'), win(2, '09:00', '09:30')];
  assert.deepEqual(slotsForWeekday(windows, 1), ['09:00', '09:30', '10:00', '14:00']);
  assert.deepEqual(slotsForWeekday(windows, 0), []);
});

test('weekdayOf reads the calendar date without timezone shifts', () => {
  assert.equal(weekdayOf('2026-12-07'), 1);
  assert.equal(weekdayOf('2026-12-06'), 0);
});

test('isOpenSlot accepts only exact opened start times', () => {
  const windows = [win(1, '09:00', '10:00')];
  assert.equal(isOpenSlot(windows, new Date(2026, 11, 7, 9, 30)), true);
  assert.equal(isOpenSlot(windows, new Date(2026, 11, 7, 9, 15)), false);
  assert.equal(isOpenSlot(windows, new Date(2026, 11, 7, 10, 0)), false);
  assert.equal(isOpenSlot(windows, new Date(2026, 11, 8, 9, 0)), false);
});

test('normalizeWindows sorts, trims seconds and accepts valid periods', () => {
  const { windows, error } = normalizeWindows([
    { weekday: '2', start_time: '14:00:00', end_time: '16:00', slot_minutes: 30 },
    { weekday: 1, start_time: '09:00', end_time: '12:00', slot_minutes: 20 },
  ]);
  assert.equal(error, undefined);
  assert.deepEqual(windows.map((w) => [w.weekday, w.start_time, w.end_time]), [[1, '09:00', '12:00'], [2, '14:00', '16:00']]);
});

test('normalizeWindows rejects bad input', () => {
  assert.ok(normalizeWindows('x').error);
  assert.ok(normalizeWindows([win(7, '09:00', '10:00')]).error);
  assert.ok(normalizeWindows([win(1, '9am', '10:00')]).error);
  assert.ok(normalizeWindows([win(1, '10:00', '09:00')]).error);
  assert.ok(normalizeWindows([win(1, '09:00', '10:00', 25)]).error);
  assert.ok(normalizeWindows([win(1, '09:00', '09:15', 30)]).error);
  assert.ok(normalizeWindows([win(1, '09:00', '11:00'), win(1, '10:30', '12:00')]).error);
});

test('an empty schedule is valid and closes every day', () => {
  assert.deepEqual(normalizeWindows([]), { windows: [] });
});
