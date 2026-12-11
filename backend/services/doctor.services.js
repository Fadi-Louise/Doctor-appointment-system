const Doctor = require("../models/doctor");
const Secretary = require("../models/secretary");
const Address = require("../models/address");
const Specialty = require("../models/specialty");
const DoctorSpecialty = require("../models/doctor_specialties");
const Appointment = require("../models/appointment");
const Patient = require("../models/patient");
const SurgeryType = require("../models/surgeryType");
const { finishSession, verifyAdminCredentials, verifySecretaryCredentials } = require("../utils/auth");
const bcrypt = require('bcrypt');
const { audit } = require('../utils/audit');
const { removeUploadedFile } = require('../utils/uploads');
const { Op } = require('sequelize');

const DOCTOR_PHOTO_FOLDER = 'doctor-photos';

// Public URL for a doctor's photo, or null when none was uploaded
const photoUrlFor = (doctor) => (doctor.photo_name ? `/api/public/doctors/${doctor.slug}/photo` : null);
const optionalText = (value, max) => (typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null);

// Creates a doctor and optional specialty; returns null when the clinic address does not exist
const createDoctorRecord = async (body) => {
  const { first_name, last_name, email, phone_number, date_of_birth, password, clinic_address_id, specialty, specialty_ar } = body;

  const existingAddress = await Address.findByPk(clinic_address_id);
  if (!existingAddress) return null;

  const createdDoctor = await Doctor.create({
    first_name,
    last_name,
    first_name_ar: optionalText(body.first_name_ar, 200),
    last_name_ar: optionalText(body.last_name_ar, 200),
    username: body.username || undefined,
    email,
    phone_number,
    date_of_birth,
    password,
    clinic_address_id,
  });

  if (specialty) {
    const [selectedSpecialty] = await Specialty.findOrCreate({
      where: { name: specialty.trim() },
      defaults: { name_ar: optionalText(specialty_ar, 255) },
    });
    await DoctorSpecialty.create({ doctor_id: createdDoctor.id, specialty_id: selectedSpecialty.id });
  }

  return createdDoctor;
};

// Create a doctor
const createDoctor = async (req, res) => {
  try {
    const createdDoctor = await createDoctorRecord(req.body);
    if (!createdDoctor) {
      return res.status(400).json({ error: 'Address not found' });
    }

    res.status(201).json({ id: createdDoctor.id });

  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

const getAllDoctors = async (req, res) => {
  try {
    const doctors = await Doctor.findAll();
    res.json(doctors);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

// Search for doctor by his ID
const getDoctorById = async (req, res) => {
  const id = req.params.id;
  try {
    const doctor = await Doctor.findByPk(id);
    if (doctor) {
      res.status(200).json(doctor);
    }
    else {
      return res.status(404).json({ message: 'doctor not found' });
    }
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

// Search for doctor by his full name
const getDoctorByName = async (req, res) => {
  const first_name = req.params.first_name;
  const last_name = req.params.last_name;
  try {
    const doctor = await Doctor.findAll({where: {first_name: first_name, last_name: last_name}});
    if (doctor) {
      res.status(200).json(doctor);
    }
    else {
      return res.status(404).json({ message: 'Doctor not found' });
    }
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

// Search for doctor by phone number
const getDoctorByPhoneNumber = async (req, res) => {
  const phone_number = req.params.phone_number;
  try {
    const doctor = await Doctor.findAll({where: {phone_number: phone_number}});
    if (doctor) {
      res.status(200).json(doctor);
    }
    else {
      return res.status(404).json({ message: 'doctor not found' });
    }
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

// Search for doctor by email
const getDoctorByEmail = async (req, res) => {
  const email = req.params.email;
  try {
    const doctor = await Doctor.findOne({where: {email: email}});
    if (doctor) {
      res.status(200).json(doctor);
    }
    else {
      return res.status(404).json({ message: 'Patient not found' });
    }
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

const updateDoctor = async (req, res) => {
  try {
    // Instance save() so the beforeUpdate hook hashes a new password
    const doctor = await Doctor.findByPk(req.params.id ?? req.body.id);

    if (!doctor) {
      return res.status(404).json({ error: 'Doctor not found' });
    }

    doctor.first_name = req.body.first_name;
    doctor.last_name = req.body.last_name;
    doctor.email = req.body.email;
    doctor.phone_number = req.body.phone_number;
    doctor.date_of_birth = req.body.date_of_birth;
    if (req.body.password) {
      doctor.password = req.body.password;
    }
    await doctor.save();

    res.json({ id: doctor.id });

  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

// Doctor edits the public profile fields shown on the hospital site
const updateDoctorProfile = async (req, res) => {
  try {
    const doctor = await Doctor.findByPk(req.params.id);
    if (!doctor) {
      return res.status(404).json({ error: 'Doctor not found' });
    }

    const clean = (value) => (typeof value === 'string' && value.trim() ? value.trim() : null);
    doctor.degrees = clean(req.body.degrees);
    doctor.bio = clean(req.body.bio);
    doctor.degrees_ar = clean(req.body.degrees_ar);
    doctor.bio_ar = clean(req.body.bio_ar);
    await doctor.save();

    res.json({
      id: doctor.id,
      degrees: doctor.degrees,
      bio: doctor.bio,
      degrees_ar: doctor.degrees_ar,
      bio_ar: doctor.bio_ar,
      photo_url: photoUrlFor(doctor),
    });
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

// Doctor uploads a profile photo; the previous file is removed
const uploadDoctorPhoto = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Choose an image to upload' });
  }
  try {
    const doctor = await Doctor.findByPk(req.params.id);
    if (!doctor) {
      await removeUploadedFile(DOCTOR_PHOTO_FOLDER, req.file.filename);
      return res.status(404).json({ error: 'Doctor not found' });
    }

    const previous = doctor.photo_name;
    doctor.photo_name = req.file.filename;
    await doctor.save();
    await removeUploadedFile(DOCTOR_PHOTO_FOLDER, previous);

    res.json({ id: doctor.id, photo_url: photoUrlFor(doctor) });
  } catch (error) {
    console.error(error);
    await removeUploadedFile(DOCTOR_PHOTO_FOLDER, req.file.filename);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

// Login doctor
const loginDoctor = async (req, res) => {
  // Sign in with a username; "email" is still accepted so older clients keep working
  const identifier = String(req.body.username ?? req.body.email ?? '').trim();
  const { password } = req.body;

  try {
    // Admin login uses ADMIN_USERNAME (or ADMIN_EMAIL) and ADMIN_PASSWORD_HASH from the environment
    if (await verifyAdminCredentials(identifier, password)) {
      await audit(req, 'admin.login', { actor: { role: 'admin' } });
      return finishSession(req, res, { role: 'admin', username: identifier }, '/app/admin');
    }

    const secretary = identifier
      ? await Secretary.findOne({ where: { username: identifier.toLowerCase() } })
      : null;
    if (secretary && typeof password === 'string' && await bcrypt.compare(password, secretary.password)) {
      await audit(req, 'secretary.login', { actor: { role: 'secretary', id: secretary.id } });
      return finishSession(req, res, {
        id: secretary.id,
        role: 'secretary',
        username: secretary.username,
      }, '/app/secretary');
    }

    if (await verifySecretaryCredentials(identifier, password)) {
      await audit(req, 'secretary.login', { actor: { role: 'secretary' } });
      return finishSession(req, res, { role: 'secretary', username: identifier }, '/app/secretary');
    }

    const doctor = identifier
      ? await Doctor.findOne({ where: { [Op.or]: [{ username: identifier }, { email: identifier }] } })
      : null;

    // Same message for unknown user and wrong password
    if (!doctor || typeof password !== 'string' || !(await bcrypt.compare(password, doctor.password))) {
      await audit(req, 'doctor.login', { outcome: 'failure' });
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    await audit(req, 'doctor.login', { actor: { role: 'doctor', id: doctor.id } });
    finishSession(req, res, { id: doctor.id, role: 'doctor' }, '/app/dashboard');
  }
  catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
}

// Delete a doctor
const deleteDoctor = async (req, res) => {
  try {
    const id = req.params.id;

    // Find the doctor
    const doctor = await Doctor.findByPk(id);

    if (!doctor) {
      return res.status(404).json({ error: 'doctor not found' });
    }

    // Remove the doctor's specialty links and the doctor in one transaction
    const deletedDoctor = await Doctor.sequelize.transaction(async (t) => {
      await DoctorSpecialty.destroy({ where: { doctor_id: doctor.id }, transaction: t });
      return doctor.destroy({ transaction: t });
    });

    await audit(req, 'doctor.delete', { actor: req.user, target: { type: 'doctor', id: doctor.id } });
    res.status(200).json({
      deletedDoctor: deletedDoctor.toJSON(),
    });

  } catch (error) {
    console.error(error);
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(409).json({ error: 'Doctor has appointments and cannot be deleted' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Doctor dashboard: today's list, pending requests and upcoming appointments
const getDoctorDashboard = async (req, res) => {
  try {
    const doctor = await Doctor.findByPk(req.params.id);
    if (!doctor) {
      return res.status(404).json({ error: 'Doctor not found' });
    }

    const appointments = await Appointment.findAll({
      where: { doctor_id: doctor.id },
      include: [Patient, SurgeryType],
      order: [['appointment_datetime', 'ASC']],
    });

    const now = new Date();
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);
    const startOfTomorrow = new Date(startOfToday);
    startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);

    const isOpen = (a) => a.status === 'pending' || a.status === 'scheduled';
    const todayAppointments = appointments.filter(a =>
      a.appointment_datetime >= startOfToday && a.appointment_datetime < startOfTomorrow && a.status !== 'canceled');
    const upcoming = appointments.filter(a => a.appointment_datetime >= now && isOpen(a)).slice(0, 20);

    const stats = {
      today: todayAppointments.length,
      pending: appointments.filter(a => a.status === 'pending').length,
      scheduled: appointments.filter(a => a.status === 'scheduled').length,
      completed: appointments.filter(a => a.status === 'completed').length,
    };

    const toRow = (a) => ({
      id: a.id,
      appointment_datetime: a.appointment_datetime,
      status: a.status,
      reason: a.reason,
      type: a.type,
      surgery: a.SurgeryType ? {
        id: a.SurgeryType.id,
        name_en: a.SurgeryType.name_en,
        name_ar: a.SurgeryType.name_ar,
        duration_minutes: a.SurgeryType.duration_minutes,
        hospital_stay_days: a.SurgeryType.hospital_stay_days,
      } : null,
      patient: a.Patient ? { id: a.Patient.id, first_name: a.Patient.first_name, last_name: a.Patient.last_name, phone_number: a.Patient.phone_number } : null,
    });
    res.json({
      doctor: {
        id: doctor.id,
        first_name: doctor.first_name,
        last_name: doctor.last_name,
        first_name_ar: doctor.first_name_ar,
        last_name_ar: doctor.last_name_ar,
        slug: doctor.slug,
      },
      stats,
      pendingRequests: appointments.filter(a => a.status === 'pending').map(toRow),
      todayAppointments: todayAppointments.map(toRow),
      upcoming: upcoming.map(toRow),
      surgeries: appointments.filter(a => a.type === 'surgery').reverse().map(toRow),
    });
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

const getDoctorPendingRequests = async (req, res) => {
  try {
    const appointments = await Appointment.findAll({
      where: { doctor_id: req.params.id, status: 'pending' },
      attributes: ['id', 'appointment_datetime', 'type'],
      include: [{ model: Patient, attributes: ['id', 'first_name', 'last_name'] }],
      order: [['appointment_datetime', 'ASC']],
    });

    res.set('Cache-Control', 'no-store');
    res.json(appointments.map((appointment) => ({
      id: appointment.id,
      appointment_datetime: appointment.appointment_datetime,
      type: appointment.type,
      patient: appointment.Patient ? {
        id: appointment.Patient.id,
        first_name: appointment.Patient.first_name,
        last_name: appointment.Patient.last_name,
      } : null,
    })));
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getAllDoctors,
  getDoctorById,
  getDoctorByName,
  getDoctorByPhoneNumber,
  getDoctorByEmail,
  createDoctor,
  createDoctorRecord,
  updateDoctor,
  updateDoctorProfile,
  uploadDoctorPhoto,
  deleteDoctor,
  loginDoctor,
  getDoctorDashboard,
  getDoctorPendingRequests,
  photoUrlFor,
  DOCTOR_PHOTO_FOLDER,
};
