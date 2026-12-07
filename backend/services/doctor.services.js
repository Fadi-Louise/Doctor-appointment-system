const Doctor = require("../models/doctor");
const Address = require("../models/address");
const Specialty = require("../models/specialty");
const DoctorSpecialty = require("../models/doctor_specialties");
const Appointment = require("../models/appointment");
const Patient = require("../models/patient");
const { startSession, verifyAdminCredentials } = require("../utils/auth");
const bcrypt = require('bcrypt');
const { audit } = require('../utils/audit');
    // Create a doctor
  const createDoctor = async (req, res) => {
  const { first_name, last_name, email, phone_number, date_of_birth, password, clinic_address_id } = req.body;

  try {

    // check if the address exists
    const existingAddress = await Address.findByPk(clinic_address_id);

    if (!existingAddress) {
      return res.status(400).json({ error: 'Address not found' });
    }

    // then create the doctor
    const createdDoctor = await Doctor.create({
      first_name,
      last_name,
      email,
      phone_number,
      date_of_birth,
      password,
      clinic_address_id,
    });
    // res.status(201).json(createdDoctor);
    res.redirect('/api/doctors');
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

const getAllDoctors = async (req, res) => {
  try {
    const doctors = await Doctor.findAll();
    res.render('detailDoctors', {doctors: doctors});
    // res.json(doctors);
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

    res.redirect('/api/doctors');
    // res.status(200).json({
    //   message: 'Doctor updated successfully',
    //   updatedDoctor: doctor.toJSON(),
    // });

  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

// doctor sign up
const signUpDoctor = async (req, res) => {
  const { first_name, last_name, email, phone_number, date_of_birth, password, clinic_address_id, specialty} = req.body;
  // console.log(req.body);
  try {
    // Check if the address exists
    const existingAddress = await Address.findByPk(clinic_address_id);
    if (!existingAddress) {
      return res.status(400).json({ error: 'Address not found' });
    }

    // Associate the doctor with specialties
    if (!specialty) {
      return res.status(400).json({ error: 'Specialty not found' });
    }

    // Create the doctor
    const createdDoctor = await Doctor.create({
      first_name,
      last_name,
      email,
      phone_number,
      date_of_birth,
      password,
      clinic_address_id,
    });

    // Create the specialty if it does not exist yet
    const [selectedSpecialty] = await Specialty.findOrCreate({ where: { name: specialty } });

    // Create the doctor_specialty
    await DoctorSpecialty.create({doctor_id: createdDoctor.id, specialty_id: selectedSpecialty.id});

    startSession(res, { id: createdDoctor.id, role: 'doctor' });

    // res.status(201).json(createdDoctor);
    const appointments = await Appointment.findAll({where: {doctor_id: createdDoctor.id}});
    const patients = await Patient.findAll({where: {id: appointments.map(appointment => appointment.patient_id)}});
    res.render('appointmentsForDr', {appointments: appointments, patients: patients, doctor: createdDoctor});
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Login doctor
const loginDoctor = async (req, res) => {
  const { email, password } = req.body;

  try {
    // Admin login uses ADMIN_EMAIL and ADMIN_PASSWORD_HASH from the environment
    if (await verifyAdminCredentials(email, password)) {
      startSession(res, { role: 'admin', email });
      await audit(req, 'admin.login', { actor: { role: 'admin' } });
      return res.redirect('/api/patients/');
    }

    const doctor = await Doctor.findOne({ where: { email } });

    // Same message for unknown email and wrong password
    if (!doctor || !(await bcrypt.compare(password, doctor.password))) {
      await audit(req, 'doctor.login', { outcome: 'failure' });
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    startSession(res, { id: doctor.id, role: 'doctor' });
    await audit(req, 'doctor.login', { actor: { role: 'doctor', id: doctor.id } });
    res.redirect(`/api/doctors/dashboard/${doctor.id}`);
    // res.status(200).json({
    //   message: 'Patient logged in successfully',
    //   token,
    // });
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
      include: [Patient],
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

    res.render('doctorDashboard', { doctor, stats, todayAppointments, upcoming });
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
  updateDoctor,
  deleteDoctor,
  signUpDoctor,
  loginDoctor,
  getDoctorDashboard,
};
