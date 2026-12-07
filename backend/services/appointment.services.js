const { Op } = require("sequelize");
const Appointment = require("../models/appointment");
const Doctor = require("../models/doctor");
const Patient = require("../models/patient");
const { audit } = require('../utils/audit');
const { isOpenSlot } = require('../utils/availability');
const { loadWindows } = require('./availability.services');
const {
    ACTIVE_STATUSES,
    CREATABLE_STATUSES,
    canTransition,
    statusForDecision,
    toSlot,
} = require("../utils/appointmentRules");

// Errors with an HTTP status are thrown inside transactions and mapped in the handler
const httpError = (status, message) => Object.assign(new Error(message), { status });

// Another active appointment for the same doctor at the same time
const findConflict = (doctor_id, when, excludeId, transaction) =>
    Appointment.findOne({
        where: {
            doctor_id,
            appointment_datetime: when,
            status: { [Op.in]: ACTIVE_STATUSES },
            ...(excludeId ? { id: { [Op.ne]: excludeId } } : {}),
        },
        transaction,
    });

// Search for all appointments
const getAllAppointments = async (req, res) => {

    try {
        const appointments = await Appointment.findAll();
        res.json(appointments);
    } catch (error) {
        console.error(error);
        if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
    }
}

// Search for appointment by its ID
const getAppointmentById = async (req, res) => {
    const id = req.params.id;

    try {

        const appointment = await Appointment.findByPk(id);

        if (appointment) {
            res.status(200).json(appointment);
        }

        else {
            return res.status(404).json({ message: 'Appointment not found' });
        }
    }
    catch (error) {
        console.error(error);
        if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
    }

}

// Search for appointments using doctor id
const getAppointmentByDoctorId = async (req, res) => {
    const doctor_id = req.params.doctor_id;

    try {

        const doctor = await Doctor.findByPk(doctor_id);

        if (!doctor)
            res.status(404).json({ message: 'Doctor not found. No appointments.' });

        else {

            const appointments = await Appointment.findAll({ where: { doctor_id: doctor_id } });

            if (appointments)
                res.status(200).json(appointments);

            else {
                res.status(404).json({ message: 'Appointments not found.' });
            }
        }
    }

    catch (error) {
        console.error(error);
    }
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
}

// Search for appointments using status
const getAppointmentByStatus = async (req, res) => {
    const status = req.params.status;

    try {

        const appointments = await Appointment.findAll({
            where:
                { status: status }
        });

        if (appointments)
            res.status(200).json(appointments);

        else {
            res.status(404).json({ message: 'Appointments not found.' });
        }
    }

    catch (error) {
        console.error(error);
    }
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
}


// Search for appointments using status
const getAppointmentByDate = async (req, res) => {
    const appointment_datetime = req.params.appointment_datetime;

    try {

        const appointments = await Appointment.findAll({
            where:
                { appointment_datetime: appointment_datetime }
        });

        if (appointments)
            res.status(200).json(appointments);

        else {
            res.status(404).json({ message: 'Appointments not found.' });
        }
    }

    catch (error) {
        console.error(error);
    }
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
}


// Books a slot inside an open transaction. Locks the doctor row so bookings for that doctor are serialized.
// With requireOpenSlot (public booking) the time must be a future slot the doctor has opened.
const reserveSlot = async (t, { doctor_id, patient_id, appointment_datetime, status = 'pending', reason, requireOpenSlot = false, surgery_type_id = null }) => {
    const doctor = await Doctor.findByPk(doctor_id, { transaction: t, lock: true });
    if (!doctor) throw httpError(404, 'Doctor not found. Can not create appointment.');

    const patient = await Patient.findByPk(patient_id, { transaction: t });
    if (!patient) throw httpError(404, 'Patient not found. Can not create appointment.');

    const when = toSlot(appointment_datetime);
    if (requireOpenSlot) {
        if (Number.isNaN(when.getTime()) || when <= new Date()) {
            throw httpError(400, 'Please choose a time in the future');
        }
        if (!isOpenSlot(await loadWindows(doctor_id, t), when)) {
            throw httpError(400, 'The doctor is not taking appointments at this time');
        }
    }
    if (await findConflict(doctor_id, when, null, t)) {
        throw httpError(409, 'The doctor already has an appointment at this time');
    }

    return Appointment.create({
        doctor_id,
        patient_id,
        appointment_datetime: when,
        status,
        reason,
        type: surgery_type_id ? 'surgery' : 'consultation',
        surgery_type_id,
    }, { transaction: t });
};

// Create an appointment
const createAppointment = async (req, res) => {

    const { doctor_id, patient_id, appointment_datetime, status = 'pending', reason } = req.body;

    if (!CREATABLE_STATUSES.includes(status)) {
        return res.status(400).json({ error: `An appointment cannot be created with status "${status}"` });
    }

    try {
        const appointment = await Appointment.sequelize.transaction((t) =>
            reserveSlot(t, { doctor_id, patient_id, appointment_datetime, status, reason }));

        res.status(201).json({ id: appointment.id });
    }

    catch (error) {
        if (error.status) return res.status(error.status).json({ error: error.message });
        console.error(error);
        if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
    }
}

// Update an appointment
const updateAppointment = async (req, res) => {
    const id = req.params.id ?? req.body.id;

    try {
        await Appointment.sequelize.transaction(async (t) => {
            const appointment = await Appointment.findByPk(id, { transaction: t, lock: true });
            if (!appointment) throw httpError(404, 'Appointment not found');

            // Non-admins cannot move an appointment to another doctor or patient
            let { doctor_id, patient_id } = req.body;
            if (req.user.role !== 'admin') {
                doctor_id = appointment.doctor_id;
                patient_id = appointment.patient_id;
            }

            const { appointment_datetime, reason } = req.body;
            const status = req.body.status ?? appointment.status;

            if (status !== appointment.status) {
                if (!canTransition(appointment.status, status)) {
                    throw httpError(409, `An appointment cannot change from ${appointment.status} to ${status}`);
                }
            }

            const patient = await Patient.findByPk(patient_id, { transaction: t });
            if (!patient) throw httpError(404, 'Patient not found. Can not update appointment.');

            const doctor = await Doctor.findByPk(doctor_id, { transaction: t, lock: true });
            if (!doctor) throw httpError(404, 'Doctor not found. Can not update appointment.');

            const when = toSlot(appointment_datetime);
            if (ACTIVE_STATUSES.includes(status) &&
                await findConflict(doctor_id, when, appointment.id, t)) {
                throw httpError(409, 'The doctor already has an appointment at this time');
            }

            await appointment.update(
                { doctor_id, patient_id, appointment_datetime: when, status, reason },
                { transaction: t }
            );
        });

        await audit(req, 'appointment.update', { actor: req.user, target: { type: 'appointment', id: Number(id) } });
        res.json({ id: Number(id) });
    }

    catch (error) {
        if (error.status) return res.status(error.status).json({ error: error.message });
        console.error(error);
        if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
    }
}

// Delete an appointment
const deleteAppointment = async (req, res) => {
    const id = req.params.id;

    try {

        const appointment = await Appointment.findByPk(id);

        if (!appointment) {
            return res.status(404).json({ error: 'Appointment not found' });
        }

        await appointment.destroy();
        await audit(req, 'appointment.delete', { actor: req.user, target: { type: 'appointment', id: appointment.id } });

        res.json({ ok: true });
    }

    catch (error) {
        console.error(error);
    }
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
}

// Doctor accepts (pending -> scheduled) or declines (pending -> canceled) a booking request
const decideAppointment = async (req, res) => {
    const id = req.params.id;
    const status = statusForDecision(req.body.decision);
    if (!status) return res.status(400).json({ error: 'decision must be accept or decline' });

    try {
        await Appointment.sequelize.transaction(async (t) => {
            const appointment = await Appointment.findByPk(id, { transaction: t, lock: true });
            if (!appointment) throw httpError(404, 'Appointment not found');
            if (appointment.status !== 'pending') {
                throw httpError(409, `Only pending requests can be decided, this one is ${appointment.status}`);
            }
            if (!canTransition(appointment.status, status)) {
                throw httpError(409, `An appointment cannot change from ${appointment.status} to ${status}`);
            }
            await appointment.update({ status }, { transaction: t });
        });

        await audit(req, 'appointment.decision', { actor: req.user, target: { type: 'appointment', id: Number(id) } });
        res.json({ id: Number(id), status });
    }

    catch (error) {
        if (error.status) return res.status(error.status).json({ error: error.message });
        console.error(error);
        if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
    }
}


module.exports = {
    getAllAppointments,
    getAppointmentById,
    getAppointmentByDoctorId,
    getAppointmentByDate,
    getAppointmentByStatus,
    createAppointment,
    reserveSlot,
    httpError,
    updateAppointment,
    decideAppointment,
    deleteAppointment
}