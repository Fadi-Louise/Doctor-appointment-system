const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizePhone, buildWaLink, buildMessage, buildMessageParts, joinMessage } = require('../utils/whatsapp');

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

test('uses declined wording for a declined request instead of canceled wording', () => {
  assert.match(buildMessage('declined', '2026-12-08T13:00:00Z'), /could not be accepted/);
  assert.match(buildMessage('canceled', '2026-12-08T13:00:00Z'), /was canceled/);
});

test('messages contain both Arabic and English', () => {
  const parts = buildMessageParts('scheduled', '2026-12-08T13:00:00Z');
  assert.match(parts.ar, /تم تأكيد موعدك/);
  assert.match(parts.en, /is confirmed/);
  const text = buildMessage('scheduled', '2026-12-08T13:00:00Z');
  assert.ok(text.indexOf('تم تأكيد') < text.indexOf('is confirmed'));
});

test('message drafts include the doctor and hospital names in both languages', () => {
  const doctor = {
    first_name: 'Mina',
    last_name: 'Assaf',
    first_name_ar: 'مينا',
    last_name_ar: 'عساف',
  };
  const parts = buildMessageParts('scheduled', '2026-12-08T13:00:00Z', doctor);
  assert.match(parts.en, /Dr\. Mina Assaf/);
  assert.match(parts.en, /Medico Surgical Hospital/);
  assert.match(parts.ar, /الدكتور مينا عساف/);
  assert.match(parts.ar, /الطبي الجراحي/);
});

test('Arabic message drafts fall back to the doctor English name when Arabic names are missing', () => {
  const parts = buildMessageParts('scheduled', '2026-12-08T13:00:00Z', {
    first_name: 'Mina',
    last_name: 'Assaf',
  });
  assert.match(parts.ar, /الدكتور Mina Assaf/);
});

test('a custom message keeps both languages and appends the image link', () => {
  const text = joinMessage({ ar: ' مرحبا ', en: 'Hello', imageUrl: 'https://x.test/a.png' });
  assert.equal(text, 'مرحبا\n\nHello\n\nhttps://x.test/a.png');
  assert.equal(joinMessage({ ar: '', en: 'Only English' }), 'Only English');
});

test('builds a wa.me link with an encoded message', () => {
  assert.equal(buildWaLink('96112345678', 'Hi & bye'), 'https://wa.me/96112345678?text=Hi%20%26%20bye');
});
