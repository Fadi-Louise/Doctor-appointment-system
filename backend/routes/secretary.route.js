const express = require('express');
const {
  getSecretaryOverview,
  createSecretaryAppointment,
  decideSecretaryAppointment,
} = require('../services/secretary.services');
const { authenticate } = require('../utils/authMiddleware');

const router = express.Router();

router.use(authenticate, (req, res, next) => (
  req.user.role === 'secretary' ? next() : res.status(403).json({ error: 'Forbidden' })
));
router.get('/overview', getSecretaryOverview);
router.post('/appointments', createSecretaryAppointment);
router.put('/appointments/:id/decision', decideSecretaryAppointment);

module.exports = router;
