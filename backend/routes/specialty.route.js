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

// Create , update, delete specialty (admin only)
router.post('/create/', requireRole(), SpecialtyValidator ,createSpecialty);
router.get('/create/', requireRole(), (req, res) => {
    res.render('createSpecialty');
});

router.put('/update', requireRole(), SpecialtyValidator ,updateSpecialty);
router.post('/update', requireRole(), SpecialtyValidator ,updateSpecialty);
router.get('/update/:id', requireRole(), (req, res) => {
    res.render('updateSpecialty', {id: req.params.id});
});
router.delete('/id/:id', requireRole(), deleteSpecialty);
router.post('/deleteSpecialty/:id', requireRole(), deleteSpecialty);
// Create, update, delete specialty
module.exports = router;
// Create, update, delete specialty
module.exports = router;