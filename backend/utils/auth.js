// utils/auth.js
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

const COOKIE_NAME = 'access_token';
const EXPIRES_IN = process.env.JWT_EXPIRES_IN || '2h';

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not set. Add it to your .env file.');
  }
  if (secret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long.');
  }
  return secret;
}

// Payload is { id, role }; admin and secretary accounts are environment-configured.
function generateToken(payload) {
  return jwt.sign(payload, getSecret(), { expiresIn: EXPIRES_IN });
}

function verifyToken(token) {
  return jwt.verify(token, getSecret());
}

// Reads the token from "Authorization: Bearer ..." or from the auth cookie
function readToken(req) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7);
  }

  for (const part of (req.headers.cookie || '').split(';')) {
    const [name, ...value] = part.trim().split('=');
    if (name === COOKIE_NAME) {
      return decodeURIComponent(value.join('='));
    }
  }
  return null;
}

// Issues a token and stores it in an httpOnly cookie so browser forms work
function startSession(res, payload) {
  const token = generateToken(payload);
  const { exp } = jwt.decode(token);
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    expires: new Date(exp * 1000),
  });
  return token;
}

// React clients send Accept: application/json; HTML forms do not
function wantsJson(req) {
  return (req.headers.accept || '').includes('application/json');
}

// React clients get the target path back; HTML forms get a redirect
function finishSession(req, res, payload, redirectTo) {
  startSession(res, payload);
  if (wantsJson(req)) {
    return res.json({ role: payload.role, redirect: redirectTo });
  }
  return res.redirect(redirectTo);
}

// Admin accounts come from env vars only; nothing is stored in the repo.
// The login name is ADMIN_USERNAME (default "admin"); ADMIN_EMAIL is also accepted.
async function verifyAdminCredentials(identifier, password) {
  const adminHash = process.env.ADMIN_PASSWORD_HASH;
  const names = [process.env.ADMIN_USERNAME || 'admin', process.env.ADMIN_EMAIL]
    .filter(Boolean)
    .map((name) => name.toLowerCase());
  if (!adminHash || !names.includes(String(identifier ?? '').trim().toLowerCase())) {
    return false;
  }
  return bcrypt.compare(String(password ?? ''), adminHash);
}

async function verifySecretaryCredentials(identifier, password) {
  const secretaryHash = process.env.SECRETARY_PASSWORD_HASH;
  const secretaryName = (process.env.SECRETARY_USERNAME || 'secretary').trim().toLowerCase();
  if (!secretaryHash || secretaryName !== String(identifier ?? '').trim().toLowerCase()) {
    return false;
  }
  return bcrypt.compare(String(password ?? ''), secretaryHash);
}

module.exports = {
  COOKIE_NAME,
  getSecret,
  generateToken,
  verifyToken,
  readToken,
  startSession,
  finishSession,
  wantsJson,
  verifyAdminCredentials,
  verifySecretaryCredentials,
};