const test = require('node:test');
const assert = require('node:assert/strict');

const { originCheck } = require('../utils/security');

const run = (req) => {
  let status = null;
  let passed = false;
  const res = { status(code) { status = code; return this; }, json() { return this; } };
  originCheck(req, res, () => { passed = true; });
  return { passed, status };
};

test('originCheck allows safe methods and same-host unsafe requests', () => {
  assert.equal(run({ method: 'GET', headers: { origin: 'https://evil.example' }, host: 'a' }).passed, true);
  assert.equal(run({ method: 'POST', headers: { origin: 'http://localhost:3001', host: 'localhost:3001' } }).passed, true);
  assert.equal(run({ method: 'POST', headers: { host: 'localhost:3001' } }).passed, true);
});

test('originCheck rejects unsafe requests from another origin', () => {
  const result = run({ method: 'POST', headers: { origin: 'https://evil.example', host: 'localhost:3001' } });
  assert.equal(result.passed, false);
  assert.equal(result.status, 403);
});

test('getSecret rejects a JWT_SECRET shorter than 32 characters', () => {
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'too-short';
  try {
    const { getSecret } = require('../utils/auth');
    assert.throws(() => getSecret(), /at least 32 characters/);
  } finally {
    process.env.JWT_SECRET = previous;
  }
});
