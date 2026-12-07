// Session endpoints for the React app
const express = require('express');
const { COOKIE_NAME, readToken, verifyToken } = require('../utils/auth');

const router = express.Router();

// Returns the signed-in role and id, or 401 when there is no valid session
router.get('/me', (req, res) => {
  const token = readToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Not signed in' });
  }
  try {
    const { role, id } = verifyToken(token);
    return res.json({ role, id: id ?? null });
  } catch {
    return res.status(401).json({ error: 'Session expired' });
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME, { path: '/' });
  res.status(204).end();
});

module.exports = router;
