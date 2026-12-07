const express = require('express');

// Specialty validator
const { SpecialtyValidator } = require('../validators/specialtyValidators');

// Specialty services
const { getAllSpecialties,
     getSpecialtyById,
     getSpecialtyByName,
     createSpecialty,
     updateSpecialty, 
     deleteSpecialty} = require('../services/specialty.services');

const { requireRole } = require('../utils/authMiddleware');

// Specialty router
const router = express.Router();

// Getters for specialties
router.get('/', getAllSpecialties);
router.get('/id/:id', getSpecialtyById);
router.get('/name/:name', getSpecialtyByName);

// Create, update and delete specialty (admin only); all responses are JSON
router.post('/create/', requireRole(), SpecialtyValidator ,createSpecialty);
router.put('/update', requireRole(), SpecialtyValidator ,updateSpecialty);
router.delete('/id/:id', requireRole(), deleteSpecialty);

module.exports = router;