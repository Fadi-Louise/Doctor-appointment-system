const test = require('node:test');
const assert = require('node:assert/strict');
const { validationResult } = require('express-validator');

const { SpecialtyValidator } = require('../validators/specialtyValidators');

// Runs the express-validator chains (all but the final error handler) against a name
const isValid = async (name) => {
  const req = { body: { name } };
  for (const middleware of SpecialtyValidator.slice(0, -1)) {
    await middleware.run(req);
  }
  return validationResult(req).isEmpty();
};

test('specialty names may contain spaces and hyphens', async () => {
  assert.equal(await isValid('Internal Medicine'), true);
  assert.equal(await isValid('Ear-Nose Care'), true);
});

test('specialty names reject digits, symbols and short names', async () => {
  assert.equal(await isValid('Cardio1'), false);
  assert.equal(await isValid('ENT!'), false);
  assert.equal(await isValid('Ab'), false);
});
