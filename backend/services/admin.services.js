const { body } = require('express-validator');
const Doctor = require('../models/doctor');
const Address = require('../models/address');
const Patient = require('../models/patient');
const Appointment = require('../models/appointment');
const Specialty = require('../models/specialty');
const SurgeryType = require('../models/surgeryType');
const AuditLog = require('../models/auditLog');
const NotificationLog = require('../models/notificationLog');
const DoctorSpecialty = require('../models/doctor_specialties');
const { audit } = require('../utils/audit');
const { createDoctorRecord } = require('./doctor.services');
const { USERNAME_PATTERN } = require('../utils/slug');
const { Op } = require('sequelize');

// Same password rule as DoctorValidator
const passwordRules = [
  body('password')
    .exists().withMessage('Password is required')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d]{8,}$/)
    .withMessage('Password must include at least one uppercase letter, one lowercase letter, and one number'),
];

// Every doctor, patient, appointment, specialty and address; password hashes are never returned
const loadOverview = async () => {
  const [doctors, patients, appointments, specialties, addresses, surgeryTypes] = await Promise.all([
    Doctor.findAll({ attributes: { exclude: ['password'] }, include: [Address], order: [['last_name', 'ASC']] }),
    Patient.findAll({ attributes: { exclude: ['password'] }, order: [['last_name', 'ASC']] }),
    Appointment.findAll({
      order: [['appointment_datetime', 'DESC']],
      limit: 200,
      include: [
        { model: Doctor, attributes: ['id', 'first_name', 'last_name', 'first_name_ar', 'last_name_ar'] },
        { model: Patient, attributes: ['id', 'first_name', 'last_name', 'phone_number'] },
        { model: SurgeryType, attributes: ['id', 'name_en', 'name_ar'] },
      ],
    }),
    Specialty.findAll({ order: [['name', 'ASC']] }),
    Address.findAll(),
    SurgeryType.findAll({ order: [['id', 'ASC']] }),
  ]);
  return { doctors, patients, appointments, specialties, addresses, surgeryTypes };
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
    if (req.body.username && await Doctor.findOne({ where: { username: req.body.username } })) {
      return res.status(409).json({ error: 'This username is already taken' });
    }
    const doctor = await createDoctorRecord(req.body);
    if (!doctor) return res.status(400).json({ error: 'Address not found' });
    await audit(req, 'doctor.create', { actor: req.user, target: { type: 'doctor', id: doctor.id } });
    res.status(201).json({ id: doctor.id, username: doctor.username });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ error: 'A doctor with this email or username already exists' });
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

const PHONE_PATTERN = /^\+[1-9][\d\s-]{7,20}$/;
const STATUSES = ['pending', 'scheduled', 'canceled', 'completed'];

// Copies only the allowed, non-empty string fields from a request body
const pick = (source, keys) => Object.fromEntries(
  keys.filter((key) => typeof source[key] === 'string' && source[key].trim() !== '').map((key) => [key, source[key].trim()]),
);

const invalid = (res, message) => res.status(400).json({ error: message });

const updateDoctorJson = async (req, res) => {
  try {
    const doctor = await Doctor.findByPk(req.params.id);
    if (!doctor) return res.status(404).json({ error: 'Doctor not found' });
    const changes = pick(req.body, ['first_name', 'last_name', 'phone_number']);
    // Arabic names are optional, so an empty value clears them
    for (const key of ['first_name_ar', 'last_name_ar']) {
      if (typeof req.body[key] === 'string') changes[key] = req.body[key].trim().slice(0, 200) || null;
    }
    if (changes.phone_number && !PHONE_PATTERN.test(changes.phone_number)) return invalid(res, 'Phone number must look like +963 xxxxxxxxx');
    if (typeof req.body.username === 'string' && req.body.username.trim()) {
      const username = req.body.username.trim().toLowerCase();
      if (!USERNAME_PATTERN.test(username)) return invalid(res, 'Username must be 3-40 characters: letters, digits, dots, dashes or underscores');
      const taken = await Doctor.findOne({ where: { username, id: { [Op.ne]: doctor.id } } });
      if (taken) return res.status(409).json({ error: 'This username is already taken' });
      changes.username = username;
    }
    if (req.body.clinic_address_id) {
      if (!(await Address.findByPk(req.body.clinic_address_id))) return invalid(res, 'Address not found');
      changes.clinic_address_id = Number(req.body.clinic_address_id);
    }
    await doctor.update(changes);
    await audit(req, 'doctor.update', { actor: req.user, target: { type: 'doctor', id: doctor.id } });
    res.json({ ok: true });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') return res.status(409).json({ error: 'This username is already taken' });
    console.error(error);
    res.status(500).json({ error: 'Could not update the doctor' });
  }
};

const updatePatientJson = async (req, res) => {
  try {
    const patient = await Patient.findByPk(req.params.id);
    if (!patient) return res.status(404).json({ error: 'Patient not found' });
    const changes = pick(req.body, ['first_name', 'last_name', 'phone_number', 'email']);
    if (changes.phone_number && !PHONE_PATTERN.test(changes.phone_number)) return invalid(res, 'Phone number must look like +963 xxxxxxxxx');
    await patient.update(changes);
    await audit(req, 'patient.update', { actor: req.user, target: { type: 'patient', id: patient.id } });
    res.json({ ok: true });
  } catch (error) {
    if (error.name === 'SequelizeValidationError') return invalid(res, 'Invalid patient details');
    console.error(error);
    res.status(500).json({ error: 'Could not update the patient' });
  }
};

const removePatientJson = async (req, res) => {
  try {
    const patient = await Patient.findByPk(req.params.id);
    if (!patient) return res.status(404).json({ error: 'Patient not found' });
    if (await Appointment.count({ where: { patient_id: patient.id } })) {
      return res.status(409).json({ error: 'Patient has appointments and cannot be removed' });
    }
    await patient.destroy();
    await audit(req, 'patient.delete', { actor: req.user, target: { type: 'patient', id: req.params.id } });
    res.json({ ok: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not remove the patient' });
  }
};

const updateAppointmentStatusJson = async (req, res) => {
  try {
    if (!STATUSES.includes(req.body.status)) return invalid(res, 'Invalid status');
    const appointment = await Appointment.findByPk(req.params.id);
    if (!appointment) return res.status(404).json({ error: 'Appointment not found' });
    await appointment.update({ status: req.body.status });
    await audit(req, 'appointment.status', { actor: req.user, target: { type: 'appointment', id: appointment.id } });
    res.json({ ok: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not update the appointment' });
  }
};

const removeAppointmentJson = async (req, res) => {
  try {
    const appointment = await Appointment.findByPk(req.params.id);
    if (!appointment) return res.status(404).json({ error: 'Appointment not found' });
    await appointment.destroy();
    await audit(req, 'appointment.delete', { actor: req.user, target: { type: 'appointment', id: req.params.id } });
    res.json({ ok: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not remove the appointment' });
  }
};

const updateSurgeryTypeJson = async (req, res) => {
  try {
    const surgery = await SurgeryType.findByPk(req.params.id);
    if (!surgery) return res.status(404).json({ error: 'Surgery not found' });
    const changes = pick(req.body, ['name_en', 'name_ar', 'summary_en', 'summary_ar']);
    for (const key of ['duration_minutes', 'hospital_stay_days']) {
      if (req.body[key] === undefined || req.body[key] === '') continue;
      const value = Number(req.body[key]);
      if (!Number.isInteger(value) || value < (key === 'duration_minutes' ? 5 : 0) || value > 100000) return invalid(res, `Invalid ${key}`);
      changes[key] = value;
    }
    await surgery.update(changes);
    await audit(req, 'surgery.update', { actor: req.user, target: { type: 'surgery_type', id: surgery.id } });
    res.json({ ok: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not update the surgery' });
  }
};

// Latest WhatsApp notices and security events
const getAdminLogs = async (req, res) => {
  try {
    const [notifications, audits] = await Promise.all([
      NotificationLog.findAll({ order: [['created_at', 'DESC']], limit: 100 }),
      AuditLog.findAll({ order: [['created_at', 'DESC']], limit: 100 }),
    ]);
    res.json({ notifications, audits });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  passwordRules,
  getAdminOverview,
  createDoctorJson,
  resetDoctorPasswordJson,
  removeDoctorJson,
  updateDoctorJson,
  updatePatientJson,
  removePatientJson,
  updateAppointmentStatusJson,
  removeAppointmentJson,
  updateSurgeryTypeJson,
  getAdminLogs,
};
