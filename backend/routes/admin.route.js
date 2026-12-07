const express = require('express');
const { requireRole } = require('../utils/authMiddleware');
const { DoctorValidator } = require('../validators/doctorValidators');
const { createDoctor } = require('../services/doctor.services');
const { passwordRules, getAdminDashboard, resetDoctorPassword, removeDoctor } = require('../services/admin.services');

const router = express.Router();

// Creator dashboard (admin only)
router.get('/', requireRole(), getAdminDashboard);
router.post('/doctors', requireRole(), DoctorValidator, createDoctor);
router.post('/doctors/:id/password', requireRole(), passwordRules, resetDoctorPassword);
router.post('/doctors/:id/delete', requireRole(), removeDoctor);

module.exports = router;
