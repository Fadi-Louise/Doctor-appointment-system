const { verifyToken, readToken } = require('./auth');
const Appointment = require('../models/appointment');
const Review = require('../models/review');

const forbidden = (res) => res.status(403).json({ error: 'Forbidden' });

// The id comes from the URL when present, otherwise from the body (form posts)
const idFrom = (req) => req.params.id ?? req.body.id;

const authenticate = (req, res, next) => {
  const token = readToken(req);

  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    req.user = verifyToken(token);
    next();
  } catch {
    res.status(401).json({ error: 'Session expired or invalid' });
  }
};

// Allows admins, or users whose role is in the list
const requireRole = (...roles) => (req, res, next) => authenticate(req, res, () => {
  if (req.user.role === 'admin' || roles.includes(req.user.role)) {
    return next();
  }
  return forbidden(res);
});

// Each owner is [role, getId]; passes when the caller has that role and the id matches
const requireOwner = (...owners) => (req, res, next) => authenticate(req, res, () => {
  if (req.user.role === 'admin') {
    return next();
  }
  const isOwner = owners.some(([role, getId]) =>
    req.user.role === role && String(getId(req)) === String(req.user.id));
  return isOwner ? next() : forbidden(res);
});

// Appointment must belong to the caller as doctor or patient
const requireAppointmentParticipant = (req, res, next) => authenticate(req, res, async () => {
  try {
    if (req.user.role === 'admin') {
      return next();
    }

    const appointment = await Appointment.findByPk(idFrom(req));
    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    const isDoctor = req.user.role === 'doctor' && String(appointment.doctor_id) === String(req.user.id);
    const isPatient = req.user.role === 'patient' && String(appointment.patient_id) === String(req.user.id);
    return isDoctor || isPatient ? next() : forbidden(res);
  } catch (error) {
    next(error);
  }
});

// Review must have been written by the caller (patient)
const requireReviewAuthor = (req, res, next) => authenticate(req, res, async () => {
  try {
    if (req.user.role === 'admin') {
      return next();
    }

    const review = await Review.findByPk(idFrom(req));
    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }

    const isAuthor = req.user.role === 'patient' && String(review.patient_id) === String(req.user.id);
    return isAuthor ? next() : forbidden(res);
  } catch (error) {
    next(error);
  }
});

module.exports = {
  idFrom,
  authenticate,
  requireRole,
  requireOwner,
  requireAppointmentParticipant,
  requireReviewAuthor,
};