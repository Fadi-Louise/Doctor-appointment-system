const express = require('express');
const { validationResult } = require('express-validator');
const { requireRole } = require('../utils/authMiddleware');
const { imageUpload } = require('../utils/uploads');
const { DoctorValidator } = require('../validators/doctorValidators');
const {
  passwordRules,
  getAdminOverview,
  createDoctorJson,
  resetDoctorPasswordJson,
  removeDoctorJson,
} = require('../services/admin.services');
const { uploadHospitalPhoto, deleteHospitalPhoto, HOSPITAL_PHOTO_FOLDER } = require('../services/hospitalPhoto.services');

const router = express.Router();

const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

// Creator-only JSON API; requireRole() admits only admins
router.get('/overview', requireRole(), getAdminOverview);
router.post('/doctors', requireRole(), DoctorValidator, createDoctorJson);
router.post('/doctors/:id/password', requireRole(), passwordRules, validateRequest, resetDoctorPasswordJson);
router.delete('/doctors/:id', requireRole(), removeDoctorJson);

// Hospital gallery shown on the public home page
router.post('/hospital-photos', requireRole(), imageUpload(HOSPITAL_PHOTO_FOLDER, 'photo'), uploadHospitalPhoto);
router.delete('/hospital-photos/:id', requireRole(), deleteHospitalPhoto);

module.exports = router;
