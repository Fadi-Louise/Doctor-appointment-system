const express = require('express');

// Getting patient validator
const { PatientValidator } = require('../validators/patientsValidators');

// Getting patient services
const { getAllPatients,
    getPatientById,
    getPatientByName,
    createPatient,
    getPatientByPhoneNumber,
    getPatientByEmail,
    updatePatient,
    deletePatient,
    signupPatient,
    loginPatient,
    getPatientDashboard } = require('../services/patient.services');


const { requireRole, requireOwner, idFrom } = require('../utils/authMiddleware');

const router = express.Router();

// Patient directory and search are admin-only
router.get('/', requireRole(), getAllPatients);
router.get('/id/:id', requireOwner(['patient', idFrom]), getPatientById);
router.get('/dashboard/:id', requireOwner(['patient', idFrom]), getPatientDashboard);
router.get('/name/:first_name/:last_name', requireRole(), getPatientByName);
router.get('/phone/:phone_number', requireRole(), getPatientByPhoneNumber);
router.get('/email/:email', requireRole(), getPatientByEmail);


// Create, update, delete patient
router.post('/create', requireRole(), PatientValidator, createPatient);
router.get('/create', requireRole(), (req, res) => {
    res.render('createPatient');
}); // for the view

// Public sign up and login
router.post('/signup', PatientValidator, signupPatient);
router.get('/signup', (req, res) => {
    res.render('signupPatient');
}); // for the view

router.post('/login', loginPatient);
router.get('/login', (req, res) => {
    res.render('loginPatient');
}); // for the view

// router.put('/updateAccount', PatientValidator, updatePatient);
router.post('/updateAccount', requireOwner(['patient', idFrom]), PatientValidator, updatePatient); // for the view
router.get('/updatePatient/:id', requireOwner(['patient', idFrom]), (req, res) => {
    const id = req.params.id;
    res.render('updatePatient', {id: id});
}); // for the view

router.delete('/deleteAccount/:id', requireOwner(['patient', idFrom]), deletePatient);
router.post('/deletePatient/:id', requireOwner(['patient', idFrom]), deletePatient); // for the view

// Export router
module.exports = router;