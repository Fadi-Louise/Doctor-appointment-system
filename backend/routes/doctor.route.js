const express = require('express');

// Getting patient validator
const { DoctorValidator } = require('../validators/doctorValidators');

// Getting patient services
const { getAllDoctors,
    getDoctorById,
    getDoctorByName,
    getDoctorByPhoneNumber,
    getDoctorByEmail,
    createDoctor,
    updateDoctor,
    deleteDoctor,
    signUpDoctor,
    loginDoctor,
    getDoctorDashboard } = require('../services/doctor.services');

const { getDoctorBookingQr } = require('../services/qr.services');
const { requireRole, requireOwner, idFrom } = require('../utils/authMiddleware');

const router = express.Router();

// Doctor directory is public so patients can find doctors to book
router.get('/', getAllDoctors);
router.get('/account/:id', requireOwner(['doctor', idFrom]), getDoctorById);
router.get('/dashboard/:id', requireOwner(['doctor', idFrom]), getDoctorDashboard);
router.get('/booking-qr/:id', requireOwner(['doctor', idFrom]), getDoctorBookingQr);
router.get('/name/:first_name/:last_name', getDoctorByName);
router.get('/phone/:phone_number', getDoctorByPhoneNumber);
router.get('/email/:email', getDoctorByEmail);

// Sign up
router.post('/signup', signUpDoctor);
router.get('/signup', (req, res) => {
    res.render('signupDoctor');
}); // rendering view

// Login
router.post('/login', loginDoctor);
router.get('/login', (req, res) => {
    res.render('loginDoctor');
}); // rendering view

// Create, update, delete doctor
router.post('/create', requireRole(), DoctorValidator, createDoctor);
router.get('/create', requireRole(), (req, res) =>{
    res.render('createDoctor');
});

router.put('/account/:id', requireOwner(['doctor', idFrom]), DoctorValidator, updateDoctor);
router.post('/updateDoctor', requireOwner(['doctor', idFrom]), DoctorValidator, updateDoctor);
router.get('/updateDoctor/:id', requireOwner(['doctor', idFrom]), (req, res) => {
    res.render('updateDoctor', {id: req.params.id});
});
router.delete('/account/:id', requireRole(), deleteDoctor);
router.post('/deleteDoctor/:id', requireRole(), deleteDoctor);

// Export router
module.exports = router;