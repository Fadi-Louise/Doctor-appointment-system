const { body, validationResult } = require('express-validator');
const Doctor = require('../models/doctor');
const Address = require('../models/address');
const Patient = require('../models/patient');
const Appointment = require('../models/appointment');
const Specialty = require('../models/specialty');
const DoctorSpecialty = require('../models/doctor_specialties');
const { audit } = require('../utils/audit');
const { createDoctorRecord } = require('./doctor.services');

// Same password rule as DoctorValidator
const passwordRules = [
  body('password')
    .exists().withMessage('Password is required')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d]{8,}$/)
    .withMessage('Password must include at least one uppercase letter, one lowercase letter, and one number'),
];

const redirectWith = (res, key, message) => res.redirect(`/admin?${key}=${encodeURIComponent(message)}`);

// Every doctor, patient, appointment, specialty and address; password hashes are never returned
const loadOverview = async () => {
  const [doctors, patients, appointments, specialties, addresses] = await Promise.all([
    Doctor.findAll({ attributes: { exclude: ['password'] }, include: [Address], order: [['last_name', 'ASC']] }),
    Patient.findAll({ attributes: { exclude: ['password'] } }),
    Appointment.findAll({ order: [['appointment_datetime', 'DESC']], limit: 100 }),
    Specialty.findAll({ order: [['name', 'ASC']] }),
    Address.findAll(),
  ]);
  return { doctors, patients, appointments, specialties, addresses };
};

// Shared by the HTML and JSON handlers; returns false when the doctor does not exist
const setDoctorPassword = async (id, password) => {
  const doctor = await Doctor.findByPk(id);
  if (!doctor) return false;

  doctor.password = password;
  await doctor.save(); // beforeUpdate hook hashes the password
  return true;
};

// Removes a doctor and their specialty links; returns false when the doctor does not exist.
// Refuses when appointments exist, because the schema cascades deletes to them.
const removeDoctorRecord = async (id) => {
  const doctor = await Doctor.findByPk(id);
  if (!doctor) return false;

  const appointmentCount = await Appointment.count({ where: { doctor_id: doctor.id } });
  if (appointmentCount > 0) {
    throw Object.assign(new Error('Doctor has appointments and cannot be removed'), { name: 'DoctorHasAppointmentsError' });
  }

  await Doctor.sequelize.transaction(async (t) => {
    await DoctorSpecialty.destroy({ where: { doctor_id: doctor.id }, transaction: t });
    await doctor.destroy({ transaction: t });
  });
  return true;
};

// HTML creator dashboard
const getAdminDashboard = async (req, res) => {
  try {
    res.render('adminDashboard', {
      ...(await loadOverview()),
      notice: req.query.notice || null,
      error: req.query.error || null,
    });
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

// Creator sets a new password for a doctor, who cannot sign up on their own
const resetDoctorPassword = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return redirectWith(res, 'error', errors.array()[0].msg);
  }
  try {
    if (!(await setDoctorPassword(req.params.id, req.body.password))) {
      return redirectWith(res, 'error', 'Doctor not found');
    }
    await audit(req, 'doctor.password_reset', { actor: req.user, target: { type: 'doctor', id: req.params.id } });
    redirectWith(res, 'notice', 'Doctor password updated');
  } catch (error) {
    console.error(error);
    redirectWith(res, 'error', 'Could not update the password');
  }
};

const removeDoctor = async (req, res) => {
  try {
    if (!(await removeDoctorRecord(req.params.id))) return redirectWith(res, 'error', 'Doctor not found');
    await audit(req, 'doctor.delete', { actor: req.user, target: { type: 'doctor', id: req.params.id } });
    redirectWith(res, 'notice', 'Doctor removed');
  } catch (error) {
    if (error.name === 'DoctorHasAppointmentsError') {
      return redirectWith(res, 'error', 'Doctor has appointments and cannot be removed');
    }
    console.error(error);
    redirectWith(res, 'error', 'Could not remove the doctor');
  }
};

// JSON API for the React creator dashboard
const getAdminOverview = async (req, res) => {
  try {
    res.json(await loadOverview());
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const createDoctorJson = async (req, res) => {
  try {
    if (await Doctor.findOne({ where: { email: req.body.email } })) {
      return res.status(409).json({ error: 'A doctor with this email already exists' });
    }
    const doctor = await createDoctorRecord(req.body);
    if (!doctor) return res.status(400).json({ error: 'Address not found' });
    await audit(req, 'doctor.create', { actor: req.user, target: { type: 'doctor', id: doctor.id } });
    res.status(201).json({ id: doctor.id });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ error: 'A doctor with this email already exists' });
    }
    console.error(error);
    res.status(500).json({ error: 'Could not create the doctor' });
  }
};

const resetDoctorPasswordJson = async (req, res) => {
  try {
    if (!(await setDoctorPassword(req.params.id, req.body.password))) {
      return res.status(404).json({ error: 'Doctor not found' });
    }
    await audit(req, 'doctor.password_reset', { actor: req.user, target: { type: 'doctor', id: req.params.id } });
    res.json({ ok: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not update the password' });
  }
};

const removeDoctorJson = async (req, res) => {
  try {
    if (!(await removeDoctorRecord(req.params.id))) return res.status(404).json({ error: 'Doctor not found' });
    await audit(req, 'doctor.delete', { actor: req.user, target: { type: 'doctor', id: req.params.id } });
    res.json({ ok: true });
  } catch (error) {
    if (error.name === 'DoctorHasAppointmentsError') {
      return res.status(409).json({ error: 'Doctor has appointments and cannot be removed' });
    }
    console.error(error);
    res.status(500).json({ error: 'Could not remove the doctor' });
  }
};

module.exports = {
  passwordRules,
  getAdminDashboard,
  resetDoctorPassword,
  removeDoctor,
  getAdminOverview,
  createDoctorJson,
  resetDoctorPasswordJson,
  removeDoctorJson,
};
