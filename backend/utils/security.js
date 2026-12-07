// utils/security.js
const rateLimit = require('express-rate-limit');

const UNSAFE_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'];

// Rejects state-changing requests whose Origin header points at another host.
// SameSite=lax cookies already block most cross-site posts; this is a second layer.
function originCheck(req, res, next) {
  if (!UNSAFE_METHODS.includes(req.method)) {
    return next();
  }

  const origin = req.headers.origin;
  if (!origin) {
    return next();
  }

  let originHost;
  try {
    originHost = new URL(origin).host;
  } catch {
    return res.status(403).json({ error: 'Forbidden' });
  }

  return originHost === req.headers.host
    ? next()
    : res.status(403).json({ error: 'Forbidden' });
}

const limiterOptions = (message) => ({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: message },
});

// Brute-force protection for login endpoints
const loginLimiter = rateLimit(limiterOptions('Too many login attempts. Try again later.'));

// Abuse protection for public signup and guest booking
const submitLimiter = rateLimit({
  ...limiterOptions('Too many requests. Try again later.'),
  limit: 60,
});

module.exports = { originCheck, loginLimiter, submitLimiter };
