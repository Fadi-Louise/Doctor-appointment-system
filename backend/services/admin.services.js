const { body, validationResult } = require('express-validator');
const Doctor = require('../models/doctor');
const Address = require('../models/address');
const Patient = require('../models/patient');
const Appointment = require('../models/appointment');
const Specialty = require('../models/specialty');
const DoctorSpecialty = require('../models/doctor_specialties');
const { audit } = require('../utils/audit');

// Same password rule as DoctorValidator
const passwordRules = [
  body('password')
    .exists().withMessage('Password is required')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d]{8,}$/)
    .withMessage('Password must include at least one uppercase letter, one lowercase letter, and one number'),
];

const redirectWith = (res, key, message) => res.redirect(`/admin?${key}=${encodeURIComponent(message)}`);

// Creator dashboard: every doctor, patient, appointment, specialty and address
const getAdminDashboard = async (req, res) => {
  try {
    const [doctors, patients, appointments, specialties, addresses] = await Promise.all([
      Doctor.findAll({ include: [Address], order: [['last_name', 'ASC']] }),
      Patient.findAll(),
      Appointment.findAll({ order: [['appointment_datetime', 'DESC']], limit: 100 }),
      Specialty.findAll({ order: [['name', 'ASC']] }),
      Address.findAll(),
    ]);
    res.render('adminDashboard', {
      doctors,
      patients,
      appointments,
      specialties,
      addresses,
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
    const doctor = await Doctor.findByPk(req.params.id);
    if (!doctor) return redirectWith(res, 'error', 'Doctor not found');

    doctor.password = req.body.password;
    await doctor.save(); // beforeUpdate hook hashes the password
    await audit(req, 'doctor.password_reset', { actor: req.user, target: { type: 'doctor', id: doctor.id } });
    redirectWith(res, 'notice', 'Doctor password updated');
  } catch (error) {
    console.error(error);
    redirectWith(res, 'error', 'Could not update the password');
  }
};

// Removes a doctor and their specialty links, unless appointments still reference them
const removeDoctor = async (req, res) => {
  try {
    const doctor = await Doctor.findByPk(req.params.id);
    if (!doctor) return redirectWith(res, 'error', 'Doctor not found');

    await Doctor.sequelize.transaction(async (t) => {
      await DoctorSpecialty.destroy({ where: { doctor_id: doctor.id }, transaction: t });
      await doctor.destroy({ transaction: t });
    });
    await audit(req, 'doctor.delete', { actor: req.user, target: { type: 'doctor', id: req.params.id } });
    redirectWith(res, 'notice', 'Doctor removed');
  } catch (error) {
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return redirectWith(res, 'error', 'Doctor has appointments and cannot be removed');
    }
    console.error(error);
    redirectWith(res, 'error', 'Could not remove the doctor');
  }
};

module.exports = {
  passwordRules,
  getAdminDashboard,
  resetDoctorPassword,
  removeDoctor,
};
