const { Op } = require("sequelize");
const Appointment = require("../models/appointment");
const Doctor = require("../models/doctor");
const Patient = require("../models/patient");
const { audit } = require('../utils/audit');
const { wantsJson } = require('../utils/auth');
const {
    ACTIVE_STATUSES,
    CREATABLE_STATUSES,
    PATIENT_ALLOWED_STATUSES,
    canTransition,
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

        // res.status(200).json(appointments);
        res.render('detailAppointments', { appointments: appointments });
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
            return res.status(404).json({ message: 'Patient not found' });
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

// Search for appointments using patient id
const getAppointmentByPatientId = async (req, res) => {
    const patient_id = req.params.patient_id;

    try {

        const patient = await Patient.findByPk(patient_id);

        if (!patient)
            res.status(404).json({ message: 'Patient not found. No appointments.' });

        else {

            const appointments = await Appointment.findAll({ where: { patient_id: patient_id } });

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
const reserveSlot = async (t, { doctor_id, patient_id, appointment_datetime, status = 'pending', reason }) => {
    const doctor = await Doctor.findByPk(doctor_id, { transaction: t, lock: true });
    if (!doctor) throw httpError(404, 'Doctor not found. Can not create appointment.');

    const patient = await Patient.findByPk(patient_id, { transaction: t });
    if (!patient) throw httpError(404, 'Patient not found. Can not create appointment.');

    const when = toSlot(appointment_datetime);
    if (await findConflict(doctor_id, when, null, t)) {
        throw httpError(409, 'The doctor already has an appointment at this time');
    }

    return Appointment.create({
        doctor_id,
        patient_id,
        appointment_datetime: when,
        status,
        reason,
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

        if (wantsJson(req)) return res.status(201).json({ id: appointment.id });
        res.redirect('/api/appointments');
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
                if (req.user.role === 'patient' && !PATIENT_ALLOWED_STATUSES.includes(status)) {
                    throw httpError(403, 'Patients can only cancel an appointment');
                }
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
        if (wantsJson(req)) return res.json({ id: Number(id) });
        res.redirect('/api/appointments');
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

        const deletedAppointment = await appointment.destroy();
        await audit(req, 'appointment.delete', { actor: req.user, target: { type: 'appointment', id: appointment.id } });

        // Send a JSON response indicating success
        // res.status(200).json({
        //     message: 'Appointment deleted successfully',
        //     deletedAppointment: deletedAppointment.toJSON(),
        // });
        res.redirect('/api/appointments');
    }

    catch (error) {
        console.error(error);
    }
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
}


module.exports = {
    getAllAppointments,
    getAppointmentById,
    getAppointmentByDoctorId,
    getAppointmentByPatientId,
    getAppointmentByDate,
    getAppointmentByStatus,
    createAppointment,
    reserveSlot,
    httpError,
    updateAppointment,
    deleteAppointment
}