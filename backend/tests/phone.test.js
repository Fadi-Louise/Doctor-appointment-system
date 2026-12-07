const test = require('node:test');
const assert = require('node:assert/strict');
const { validationResult } = require('express-validator');

const { phoneCheck } = require('../validators/phone');

const isValid = async (phone_number) => {
  const req = { body: { phone_number } };
  await phoneCheck('phone_number').run(req);
  return validationResult(req).isEmpty();
};

test('phone numbers with a country code and spaces or dashes are accepted', async () => {
  assert.equal(await isValid('+963 949273589'), true);
  assert.equal(await isValid('+963-949-273-589'), true);
});

test('phone numbers without a country code are rejected', async () => {
  assert.equal(await isValid('949273589'), false);
  assert.equal(await isValid('12345678'), false);
});
