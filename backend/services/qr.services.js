const Doctor = require('../models/doctor');
const Patient = require('../models/patient');
const Appointment = require('../models/appointment');
const { audit } = require('../utils/audit');
const { qrPng, qrSvg, signVerificationToken, readVerificationToken } = require('../utils/qr');

const originOf = (req) => `${req.protocol}://${req.get('host')}`;

// Sends the QR as PNG by default, or SVG with ?format=svg
const sendQr = async (res, text, format) => {
    if (format === 'svg') {
        res.type('image/svg+xml').send(await qrSvg(text));
    } else {
        res.type('image/png').send(await qrPng(text));
    }
};

// QR that opens the doctor's public booking page
const getDoctorBookingQr = async (req, res, next) => {
    try {
        const doctor = await Doctor.findByPk(req.params.id);
        if (!doctor) {
            return res.status(404).json({ error: 'Doctor not found' });
        }
        await sendQr(res, `${originOf(req)}/book/${doctor.slug}`, req.query.format);
    } catch (error) {
        next(error);
    }
};

// QR for an appointment. It encodes a signed verification link for clinic staff.
const getAppointmentQr = async (req, res, next) => {
    try {
        const appointment = await Appointment.findByPk(req.params.id);
        if (!appointment) {
            return res.status(404).json({ error: 'Appointment not found' });
        }
        const token = signVerificationToken(appointment);
        await sendQr(res, `${originOf(req)}/api/appointments/verify/${token}`, req.query.format);
    } catch (error) {
        next(error);
    }
};

// Staff page opened from the QR. Only the appointment's doctor or an admin may view it.
const verifyAppointment = async (req, res, next) => {
    try {
        let payload;
        try {
            payload = readVerificationToken(req.params.token);
        } catch {
            return res.status(400).render('verifyAppointment', { appointment: null, error: 'This QR code is invalid or has expired.' });
        }

        const appointment = await Appointment.findByPk(payload.appointment_id);
        if (!appointment) {
            return res.status(404).render('verifyAppointment', { appointment: null, error: 'Appointment not found.' });
        }

        if (req.user.role === 'doctor' && String(appointment.doctor_id) !== String(req.user.id)) {
            return res.status(403).render('verifyAppointment', { appointment: null, error: 'This appointment belongs to another doctor.' });
        }

        const [doctor, patient] = await Promise.all([
            Doctor.findByPk(appointment.doctor_id),
            Patient.findByPk(appointment.patient_id),
        ]);
        await audit(req, 'appointment.verify', {
            actor: req.user,
            target: { type: 'appointment', id: appointment.id },
        });
        res.render('verifyAppointment', { appointment, doctor, patient, error: null });
    } catch (error) {
        next(error);
    }
};

module.exports = { getDoctorBookingQr, getAppointmentQr, verifyAppointment };
