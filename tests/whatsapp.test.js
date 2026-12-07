const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizePhone, buildWaLink } = require('../utils/whatsapp');

test('adds the default country code to an 8-digit local number', () => {
  assert.equal(normalizePhone('12345678', '961'), '96112345678');
});

test('returns null for an 8-digit number when no country code is set', () => {
  assert.equal(normalizePhone('12345678', ''), null);
});

test('keeps an international number and strips formatting', () => {
  assert.equal(normalizePhone('+961 1 234 567', '961'), '9611234567');
});

test('converts a 00 prefix to digits without the plus sign', () => {
  assert.equal(normalizePhone('0096112345678', '961'), '96112345678');
});

test('rejects numbers that are too short or too long', () => {
  assert.equal(normalizePhone('1234567', '961'), null);
  assert.equal(normalizePhone('1234567890123456', '961'), null);
});

test('builds a wa.me link with an encoded message', () => {
  assert.equal(buildWaLink('96112345678', 'Hi & bye'), 'https://wa.me/96112345678?text=Hi%20%26%20bye');
});
