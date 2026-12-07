const express = require('express');
const { Op } = require('sequelize');
const Doctor = require('../models/doctor');
const Specialty = require('../models/specialty');
const Appointment = require('../models/appointment');
const HospitalPhoto = require('../models/hospitalPhoto');
const { ACTIVE_STATUSES } = require('../utils/appointmentRules');
const { imagePath, imageMimeType } = require('../utils/uploads');
const { photoUrlFor, DOCTOR_PHOTO_FOLDER } = require('../services/doctor.services');
const { loadWindows } = require('../services/availability.services');
const { slotsForWeekday, weekdayOf } = require('../utils/availability');

const router = express.Router();

// Serves an uploaded image; no-cache so an updated photo shows up immediately
const sendImage = (res, folder, storedName) => {
    res.set('Cache-Control', 'no-cache');
    res.type(imageMimeType(storedName));
    res.sendFile(imagePath(folder, storedName), (error) => {
        if (error && !res.headersSent) res.status(404).json({ error: 'Image not found' });
    });
};

// Read-only JSON for the React site. Only non-sensitive columns are returned (never passwords or contact details).
router.get('/doctors', async (req, res, next) => {
    try {
        const doctors = await Doctor.findAll({
            attributes: ['id', 'first_name', 'last_name', 'slug', 'degrees', 'bio', 'photo_name'],
            order: [['last_name', 'ASC']],
        });
        res.json(doctors.map((d) => ({
            id: d.id,
            first_name: d.first_name,
            last_name: d.last_name,
            slug: d.slug,
            degrees: d.degrees,
            bio: d.bio,
            photo_url: photoUrlFor(d),
        })));
    } catch (error) {
        next(error);
    }
});

router.get('/doctors/:slug/photo', async (req, res, next) => {
    try {
        const doctor = await Doctor.findOne({ where: { slug: req.params.slug }, attributes: ['photo_name'] });
        if (!doctor || !doctor.photo_name) return res.status(404).json({ error: 'Photo not found' });
        sendImage(res, DOCTOR_PHOTO_FOLDER, doctor.photo_name);
    } catch (error) {
        next(error);
    }
});

// Hospital gallery, newest first
router.get('/hospital-photos', async (req, res, next) => {
    try {
        const photos = await HospitalPhoto.findAll({
            attributes: ['id', 'caption'],
            order: [['uploaded_at', 'DESC']],
        });
        res.json(photos.map((p) => ({ id: p.id, caption: p.caption, url: `/api/public/hospital-photos/${p.id}/file` })));
    } catch (error) {
        next(error);
    }
});

router.get('/hospital-photos/:id/file', async (req, res, next) => {
    try {
        const photo = await HospitalPhoto.findByPk(req.params.id, { attributes: ['stored_name'] });
        if (!photo) return res.status(404).json({ error: 'Photo not found' });
        sendImage(res, 'hospital-photos', photo.stored_name);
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

// For one doctor on one day: every start time they offer ("slots") and which of those are taken ("booked").
// "scheduled" is false until the doctor has entered any opening hours.
router.get('/doctors/:slug/availability', async (req, res, next) => {
    try {
        const { date } = req.query;
        if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(new Date(`${date}T00:00:00`).getTime())) {
            return res.status(400).json({ error: 'date must be in the format YYYY-MM-DD' });
        }

        const doctor = await Doctor.findOne({ where: { slug: req.params.slug }, attributes: ['id'] });
        if (!doctor) return res.status(404).json({ error: 'Doctor not found' });

        const windows = await loadWindows(doctor.id);
        const slots = slotsForWeekday(windows, weekdayOf(date));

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
        res.json({ date, scheduled: windows.length > 0, slots, booked: [...new Set(booked)].sort() });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
