const express = require('express');
const Doctor = require('../models/doctor');
const Specialty = require('../models/specialty');

const router = express.Router();

// Read-only JSON for the React site. Only non-sensitive columns are returned (never passwords or contact details).
router.get('/doctors', async (req, res, next) => {
    try {
        const doctors = await Doctor.findAll({
            attributes: ['id', 'first_name', 'last_name', 'slug'],
            order: [['last_name', 'ASC']],
        });
        res.json(doctors);
    } catch (error) {
        next(error);
    }
});

router.get('/specialties', async (req, res, next) => {
    try {
        const specialties = await Specialty.findAll({
            attributes: ['id', 'name'],
            order: [['name', 'ASC']],
        });
        res.json(specialties);
    } catch (error) {
        next(error);
    }
});

module.exports = router;
