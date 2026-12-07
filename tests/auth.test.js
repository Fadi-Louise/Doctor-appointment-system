const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'test-secret-for-unit-tests-0123456789abcdef';
const { generateToken, verifyToken, readToken, COOKIE_NAME } = require('../utils/auth');

test('round-trips the id and role in a token', () => {
  const decoded = verifyToken(generateToken({ id: 7, role: 'doctor' }));
  assert.equal(decoded.id, 7);
  assert.equal(decoded.role, 'doctor');
});

test('rejects a token signed with a different secret', () => {
  const forged = generateToken({ id: 1, role: 'admin' });
  process.env.JWT_SECRET = 'another-secret-0123456789abcdef-xyz';
  try {
    assert.throws(() => verifyToken(forged));
  } finally {
    process.env.JWT_SECRET = 'test-secret-for-unit-tests-0123456789abcdef';
  }
});

test('reads the token from a Bearer header', () => {
  const req = { headers: { authorization: 'Bearer abc.def.ghi' } };
  assert.equal(readToken(req), 'abc.def.ghi');
});

test('reads the token from the auth cookie among other cookies', () => {
  const req = { headers: { cookie: `theme=dark; ${COOKIE_NAME}=abc.def; other=1` } };
  assert.equal(readToken(req), 'abc.def');
});

test('returns null when no token is sent', () => {
  assert.equal(readToken({ headers: {} }), null);
});
