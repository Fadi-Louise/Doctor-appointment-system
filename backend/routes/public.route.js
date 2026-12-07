const express = require('express');
const { Op } = require('sequelize');
const Doctor = require('../models/doctor');
const Specialty = require('../models/specialty');
const Appointment = require('../models/appointment');
const { ACTIVE_STATUSES } = require('../utils/appointmentRules');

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

// Booked start times ("HH:MM") for one doctor on one day, so the booking page can mark them as taken
router.get('/doctors/:slug/availability', async (req, res, next) => {
    try {
        const { date } = req.query;
        if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return res.status(400).json({ error: 'date must be in the format YYYY-MM-DD' });
        }

        const doctor = await Doctor.findOne({ where: { slug: req.params.slug }, attributes: ['id'] });
        if (!doctor) return res.status(404).json({ error: 'Doctor not found' });

        const start = new Date(`${date}T00:00:00`);
        const end = new Date(start);
        end.setDate(end.getDate() + 1);

        const appointments = await Appointment.findAll({
            where: {
                doctor_id: doctor.id,
                appointment_datetime: { [Op.gte]: start, [Op.lt]: end },
                status: { [Op.in]: ACTIVE_STATUSES },
            },
            attributes: ['appointment_datetime'],
        });

        const pad = (n) => String(n).padStart(2, '0');
        const booked = appointments.map((a) => {
            const d = new Date(a.appointment_datetime);
            return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
        });
        res.json({ date, booked: [...new Set(booked)].sort() });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
