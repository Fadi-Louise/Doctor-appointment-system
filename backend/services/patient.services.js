const Patient = require("../models/patient");
const Address = require("../models/address");
const Doctor = require("../models/doctor");
const Appointment = require("../models/appointment");
const { finishSession, verifyAdminCredentials, wantsJson } = require("../utils/auth");
const bcrypt = require('bcrypt');
const { audit } = require('../utils/audit');
const createPatient = async (req, res) => {
  const { first_name, last_name, email, phone_number, date_of_birth, password, address_id } = req.body;

  try {

    const existingAddress = await Address.findByPk(address_id);

    if (!existingAddress) {
      return res.status(400).json({ error: 'Address not found' });
    }

    const patient = await Patient.create({
      first_name,
      last_name,
      email,
      phone_number,
      date_of_birth,
      password,
      address_id,
    });

    // res.status(201).json({
    //   message: 'Patient created successfully',
    //   patient: patient.toJSON(),
    // });

    res.redirect('/api/patients/');

  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};


const getAllPatients = async (req, res) => {
  try {
    const patients = await Patient.findAll();
    res.render('detailPatient', {patients: patients});
    // res.status(200).json(patients);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

const getPatientById = async (req, res) => {
  const id = req.params.id;
  try {
    const patient = await Patient.findByPk(id);
    if (patient) {
      res.status(200).json(patient);
    }
    else {
      return res.status(404).json({ message: 'Patient not found' });
    }
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

const getPatientByName = async (req, res) => {
  const first_name = req.params.first_name;
  const last_name = req.params.last_name;
  try {
    const patient = await Patient.findAll({where: {first_name: first_name, last_name: last_name}});
    if (patient) {
      res.status(200).json(patient);
    }
    else {
      return res.status(404).json({ message: 'Patient not found' });
    }
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

const getPatientByPhoneNumber = async (req, res) => {
  const phone_number = req.params.phone_number;
  try {
    const patient = await Patient.findAll({where: {phone_number: phone_number}});
    if (patient) {
      res.status(200).json(patient);
    }
    else {
      return res.status(404).json({ message: 'Patient not found' });
    }
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

// Get patient by email
const getPatientByEmail = async (req, res) => {
  const email = req.params.email;
  try {
    const patient = await Patient.findAll({where: {email: email}});
    if (patient) {
      res.status(200).json(patient);
    }
    else {
      return res.status(404).json({ message: 'Patient not found' });
    }
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

// const updatePatient = async (req, res) => {
//   try {
//     const updatedPatient = await Patient.update(
//       {
//         first_name: req.body.first_name,
//         last_name: req.body.last_name,
//         email: req.body.email,
//         phone_number: req.body.phone_number,
//         date_of_birth: req.body.date_of_birth,
//         password: req.body.password,
//       },
//       { where: { id: req.body.id } }
//     );

//     if(!updatedPatient) {
//       // return res.status(404).json({ error: 'Patient not found' });
//       res.render('updatePatient', {error: 'Patient not found'});
//     }

//     // res.status(200).json({
//     //   message: 'Patient updated successfully',
//     //   updatedPatient: updatedPatient.toJSON,
//     // });

//     res.render('updatePatient',
//      {message: 'Patient updated successfully',
//       updatedPatient: updatedPatient.toJSON});

//   } catch (error) {
//     console.error(error);
//   }
// };

const updatePatient = async (req, res) => {
  try {
    const patient = await Patient.findOne({ where: { id: req.body.id } });

    if(!patient) {
      res.render('updatePatient', {error: 'Patient not found'});
      return;
    }

    patient.first_name = req.body.first_name;
    patient.last_name = req.body.last_name;
    patient.email = req.body.email;
    patient.phone_number = req.body.phone_number;
    patient.date_of_birth = req.body.date_of_birth;
    if (req.body.password) {
      patient.password = req.body.password;
    }

    const updatedPatient = await patient.save();

    // res.render('updatePatient', {
    //   message: 'Patient updated successfully',
    //   updatedPatient: updatedPatient
    // });

    res.redirect('/api/patients/');
      
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

  // Delete patient
const deletePatient = async (req, res) => {
  try {
    const id = req.params.id;
    const patient = await Patient.findByPk(id);

    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    const deletedPatient = await patient.destroy();
    await audit(req, 'patient.delete', { actor: req.user, target: { type: 'patient', id: patient.id } });
    
    // // Send a JSON response indicating success
    // res.status(200).json({
    //   message: 'Patient deleted successfully',
    //   deletedPatient: deletedPatient.toJSON(),
    // });

    res.redirect('/api/patients/');

  } catch (error) {
    console.error(error);
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(409).json({ error: 'Patient has appointments and cannot be deleted' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Signup patient
const signupPatient = async (req, res) => {
  const { first_name, last_name, email, phone_number, date_of_birth, password, address_id } = req.body;

  try {

    const existingAddress = await Address.findByPk(address_id);

    if (!existingAddress) {
      return res.status(400).json({ error: 'Address not found' });
    }

    const patient = await Patient.create({
      first_name,
      last_name,
      email,
      phone_number,
      date_of_birth,
      password,
      address_id,
    });

    finishSession(req, res, { id: patient.id, role: 'patient' }, `/api/patients/dashboard/${patient.id}`);
    // res.status(201).json({
    //   message: 'Patient created successfully',
    //   patient: patient.toJSON(),
    //   token,
    // });

  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};



// Login patient
const loginPatient = async (req, res) => {
  const { email, password } = req.body;

  try {
    // Admin login uses ADMIN_EMAIL and ADMIN_PASSWORD_HASH from the environment
    if (await verifyAdminCredentials(email, password)) {
      await audit(req, 'admin.login', { actor: { role: 'admin' } });
      return finishSession(req, res, { role: 'admin', email }, '/admin');
    }

    const patient = await Patient.findOne({ where: { email } });

    // Same message for unknown email, missing password and wrong password
    if (!patient || !patient.password || !(await bcrypt.compare(password, patient.password))) {
      await audit(req, 'patient.login', { outcome: 'failure' });
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    await audit(req, 'patient.login', { actor: { role: 'patient', id: patient.id } });
    finishSession(req, res, { id: patient.id, role: 'patient' }, `/api/patients/dashboard/${patient.id}`);
  }
  catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
}

// Patient dashboard: upcoming and past appointments with the doctor's name
const getPatientDashboard = async (req, res) => {
  try {
    const patient = await Patient.findByPk(req.params.id);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    const appointments = await Appointment.findAll({
      where: { patient_id: patient.id },
      include: [Doctor],
      order: [['appointment_datetime', 'ASC']],
    });

    const now = new Date();
    const isOpen = (a) => a.status === 'pending' || a.status === 'scheduled';
    const upcoming = appointments.filter(a => a.appointment_datetime >= now && isOpen(a));
    const past = appointments.filter(a => !(a.appointment_datetime >= now && isOpen(a))).reverse();

    const stats = {
      upcoming: upcoming.length,
      pending: appointments.filter(a => a.status === 'pending').length,
      scheduled: appointments.filter(a => a.status === 'scheduled').length,
      completed: appointments.filter(a => a.status === 'completed').length,
    };

    if (wantsJson(req)) {
      const toRow = (a) => ({
        id: a.id,
        appointment_datetime: a.appointment_datetime,
        status: a.status,
        reason: a.reason,
        doctor: a.Doctor ? { id: a.Doctor.id, first_name: a.Doctor.first_name, last_name: a.Doctor.last_name } : null,
      });
      return res.json({
        patient: { id: patient.id, first_name: patient.first_name, last_name: patient.last_name },
        stats,
        upcoming: upcoming.map(toRow),
        past: past.map(toRow),
      });
    }

    res.render('patientDashboard', { patient, stats, upcoming, past });
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getPatientDashboard,
  createPatient,
  getAllPatients,
  getPatientById,
  getPatientByName,
  getPatientByPhoneNumber,
  getPatientByEmail,
  updatePatient,
  deletePatient,
  signupPatient,
  loginPatient,
};
