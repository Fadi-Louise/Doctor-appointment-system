const { test } = require('node:test');
const assert = require('node:assert/strict');
const { finishSession } = require('../utils/auth');

process.env.JWT_SECRET ||= 'test-secret-at-least-32-characters-long';

function fakeRes() {
  const res = {
    cookies: [],
    body: undefined,
    location: undefined,
    cookie(name, value) { this.cookies.push(name); },
    json(body) { this.body = body; return this; },
    redirect(path) { this.location = path; return this; },
  };
  return res;
}

test('finishSession returns JSON with the target path for API clients', () => {
  const res = fakeRes();
  const req = { headers: { accept: 'application/json' } };
  finishSession(req, res, { id: 7, role: 'patient' }, '/api/patients/dashboard/7');
  assert.deepEqual(res.cookies, ['access_token']);
  assert.deepEqual(res.body, { role: 'patient', redirect: '/api/patients/dashboard/7' });
  assert.equal(res.location, undefined);
});

test('finishSession redirects for HTML form posts', () => {
  const res = fakeRes();
  const req = { headers: { accept: 'text/html,application/xhtml+xml' } };
  finishSession(req, res, { role: 'admin', email: 'a@example.com' }, '/admin');
  assert.equal(res.location, '/admin');
  assert.equal(res.body, undefined);
});
