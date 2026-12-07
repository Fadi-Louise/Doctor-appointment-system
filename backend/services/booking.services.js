const { validationResult } = require('express-validator');
const Doctor = require('../models/doctor');
const Patient = require('../models/patient');
const SurgeryType = require('../models/surgeryType');
const DoctorSpecialty = require('../models/doctor_specialties');
const { reserveSlot, httpError } = require('./appointment.services');
const { audit } = require('../utils/audit');

// Looks for a registered account first. Guest records with the same email are reused.
// Without an email there is nothing to match on, so every booking gets its own guest record.
const findOrCreateGuest = async (values, t) => {
    if (values.email) {
        const matches = await Patient.findAll({ where: { email: values.email }, transaction: t, lock: true });

        if (matches.some((patient) => patient.password)) {
            throw httpError(409, 'This email has an account. Log in to book an appointment.');
        }
        if (matches.length) return matches[0];
    }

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
    email: body.email?.trim() || null,
    phone_number: body.phone_number,
    date_of_birth: body.date_of_birth,
    appointment_datetime: body.appointment_datetime,
    reason: body.reason?.trim() || null,
    surgery_type_id: body.surgery_type_id ? Number(body.surgery_type_id) : null,
});

// A surgery must exist and be performed by a doctor of its specialty
const checkSurgery = async (doctorId, surgeryTypeId, t) => {
    const surgery = await SurgeryType.findByPk(surgeryTypeId, { transaction: t });
    if (!surgery) throw httpError(400, 'Choose a valid surgery');
    const link = await DoctorSpecialty.findOne({ where: { doctor_id: doctorId, specialty_id: surgery.specialty_id }, transaction: t });
    if (!link) throw httpError(400, 'This doctor does not perform the selected surgery');
};

const getBookingForm = async (req, res) => {
    try {
        const doctor = await Doctor.findOne({ where: { slug: req.params.slug }, attributes: ['id', 'first_name', 'last_name', 'first_name_ar', 'last_name_ar', 'slug'] });
        return doctor
            ? res.json({ doctor })
            : res.status(404).json({ error: 'Doctor not found' });
    } catch (error) {
        console.error(error);
        if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
    }
};

const submitBooking = async (req, res) => {
    let doctor = null;
    try {
        doctor = await Doctor.findOne({ where: { slug: req.params.slug }, attributes: ['id', 'first_name', 'last_name', 'first_name_ar', 'last_name_ar', 'slug'] });
        if (!doctor) return res.status(404).json({ error: 'Doctor not found' });

        const errors = validationResult(req);
        if (!errors.isEmpty()) return res.status(400).json({ error: errors.array()[0].msg });

        const values = pickValues(req.body);
        const appointment = await Doctor.sequelize.transaction(async (t) => {
            const patient = await findOrCreateGuest(values, t);
            if (values.surgery_type_id) await checkSurgery(doctor.id, values.surgery_type_id, t);
            return reserveSlot(t, {
                doctor_id: doctor.id,
                patient_id: patient.id,
                appointment_datetime: values.appointment_datetime,
                reason: values.reason,
                requireOpenSlot: true,
                surgery_type_id: values.surgery_type_id,
            });
        });

        await audit(req, 'booking.create', { target: { type: 'appointment', id: appointment.id } });
        res.status(201).json({
            doctor,
            appointment: {
                id: appointment.id,
                appointment_datetime: appointment.appointment_datetime,
                status: appointment.status,
                type: appointment.type,
            },
        });
    } catch (error) {
        if (error.status && doctor) {
            return res.status(error.status).json({ error: error.message });
        }
        console.error(error);
        if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
    }
};

module.exports = { getBookingForm, submitBooking };
