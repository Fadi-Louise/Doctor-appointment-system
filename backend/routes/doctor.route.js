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
    updateDoctorProfile,
    uploadDoctorPhoto,
    deleteDoctor,
    loginDoctor,
    getDoctorDashboard,
    getDoctorPendingRequests,
    DOCTOR_PHOTO_FOLDER } = require('../services/doctor.services');

const { getDoctorBookingQr } = require('../services/qr.services');
const { getAvailability, saveAvailability } = require('../services/availability.services');
const { listPatients, getPatientFile, getReport } = require('../services/doctorInsights.services');
const { requireRole, requireOwner, idFrom } = require('../utils/authMiddleware');
const { imageUpload } = require('../utils/uploads');
const { DoctorProfileValidator } = require('../validators/doctorValidators');

const router = express.Router();

// Public directory is served by /api/public/doctors (no contact fields); these return full records
router.get('/', requireRole(), getAllDoctors);
router.get('/account/:id', requireOwner(['doctor', idFrom]), getDoctorById);
router.get('/dashboard/:id', requireOwner(['doctor', idFrom]), getDoctorDashboard);
router.get('/dashboard/:id/pending', requireOwner(['doctor', idFrom]), getDoctorPendingRequests);
router.get('/booking-qr/:id', requireOwner(['doctor', idFrom]), getDoctorBookingQr);
router.get('/name/:first_name/:last_name', requireRole(), getDoctorByName);
router.get('/phone/:phone_number', requireRole(), getDoctorByPhoneNumber);
router.get('/email/:email', requireRole(), getDoctorByEmail);

// Doctor accounts are created by the creator/admin, so there is no public signup
// Login
router.post('/login', loginDoctor);

// Create, update, delete doctor
router.post('/create', requireRole(), DoctorValidator, createDoctor);

router.put('/account/:id', requireOwner(['doctor', idFrom]), DoctorValidator, updateDoctor);
router.post('/updateDoctor', requireOwner(['doctor', idFrom]), DoctorValidator, updateDoctor);
// Doctor edits their own degrees and bio, and uploads a profile photo
router.put('/account/:id/profile', requireOwner(['doctor', idFrom]), DoctorProfileValidator, updateDoctorProfile);
// Doctor sets the days and times they are open for booking
router.get('/account/:id/availability', requireOwner(['doctor', idFrom]), getAvailability);
router.put('/account/:id/availability', requireOwner(['doctor', idFrom]), saveAvailability);
// The doctor's own patients (data, history, records, WhatsApp log) and activity report
router.get('/account/:id/patients', requireOwner(['doctor', idFrom]), listPatients);
router.get('/account/:id/patients/:patientId', requireOwner(['doctor', idFrom]), getPatientFile);
router.get('/account/:id/report', requireOwner(['doctor', idFrom]), getReport);
router.post('/account/:id/photo', requireOwner(['doctor', idFrom]), imageUpload(DOCTOR_PHOTO_FOLDER, 'photo'), uploadDoctorPhoto);
router.delete('/account/:id', requireRole(), deleteDoctor);
router.post('/deleteDoctor/:id', requireRole(), deleteDoctor);

// Export router
module.exports = router;