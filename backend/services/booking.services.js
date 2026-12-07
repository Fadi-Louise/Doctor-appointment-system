const { validationResult } = require('express-validator');
const Doctor = require('../models/doctor');
const Patient = require('../models/patient');
const { reserveSlot, httpError } = require('./appointment.services');
const { audit } = require('../utils/audit');
const { wantsJson } = require('../utils/auth');

// Looks for a registered account first. Guest records with the same email are reused.
const findOrCreateGuest = async (values, t) => {
    const matches = await Patient.findAll({ where: { email: values.email }, transaction: t, lock: true });

    if (matches.some((patient) => patient.password)) {
        throw httpError(409, 'This email has an account. Log in to book an appointment.');
    }
    if (matches.length) return matches[0];

    return Patient.create({
        first_name: values.first_name,
        last_name: values.last_name,
        email: values.email,
        phone_number: values.phone_number,
        date_of_birth: values.date_of_birth,
    }, { transaction: t });
};

const pickValues = (body) => ({
    first_name: body.first_name?.trim(),
    last_name: body.last_name?.trim(),
    email: body.email?.trim(),
    phone_number: body.phone_number,
    date_of_birth: body.date_of_birth,
    appointment_datetime: body.appointment_datetime,
    reason: body.reason?.trim() || null,
});

const getBookingForm = async (req, res) => {
    try {
        if (wantsJson(req)) {
            const doctor = await Doctor.findOne({ where: { slug: req.params.slug }, attributes: ['id', 'first_name', 'last_name', 'slug'] });
            return doctor
                ? res.json({ doctor })
                : res.status(404).json({ error: 'Doctor not found' });
        }
        const doctor = await Doctor.findOne({ where: { slug: req.params.slug } });
        res.status(doctor ? 200 : 404).render('bookDoctor', { doctor, error: null, values: {} });
    } catch (error) {
        console.error(error);
        if (!res.headersSent) res.status(500).send('Internal server error');
    }
};

const submitBooking = async (req, res) => {
    const json = wantsJson(req);
    let doctor = null;
    try {
        doctor = await Doctor.findOne({ where: { slug: req.params.slug }, attributes: ['id', 'first_name', 'last_name', 'slug'] });
        if (!doctor) {
            if (json) return res.status(404).json({ error: 'Doctor not found' });
            return res.status(404).render('bookDoctor', { doctor, error: null, values: {} });
        }

        const values = pickValues(req.body);
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            if (json) return res.status(400).json({ error: errors.array()[0].msg });
            return res.status(400).render('bookDoctor', { doctor, error: errors.array()[0].msg, values });
        }

        const appointment = await Doctor.sequelize.transaction(async (t) => {
            const patient = await findOrCreateGuest(values, t);
            return reserveSlot(t, {
                doctor_id: doctor.id,
                patient_id: patient.id,
                appointment_datetime: values.appointment_datetime,
                reason: values.reason,
            });
        });

        await audit(req, 'booking.create', { target: { type: 'appointment', id: appointment.id } });
        if (json) {
            return res.status(201).json({
                doctor,
                appointment: {
                    id: appointment.id,
                    appointment_datetime: appointment.appointment_datetime,
                    status: appointment.status,
                },
            });
        }
        res.render('bookingConfirmed', { doctor, appointment });
    } catch (error) {
        if (error.status && doctor) {
            if (json) return res.status(error.status).json({ error: error.message });
            return res.status(error.status).render('bookDoctor', { doctor, error: error.message, values: pickValues(req.body) });
        }
        console.error(error);
        if (!res.headersSent) {
            if (json) return res.status(500).json({ error: 'Internal server error' });
            res.status(500).send('Internal server error');
        }
    }
};

module.exports = { getBookingForm, submitBooking };
