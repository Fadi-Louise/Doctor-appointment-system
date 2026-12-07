const { Op } = require('sequelize');
const Appointment = require('../models/appointment');
const Patient = require('../models/patient');
const SurgeryType = require('../models/surgeryType');
const MedicalRecord = require('../models/medicalRecord');
const NotificationLog = require('../models/notificationLog');
const { dateKey } = require('../utils/availability');
const { reportRange, ageOn } = require('../utils/report');

const fail = (res, error) => {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
};

const surgeryJson = (surgery) => (surgery ? { id: surgery.id, name_en: surgery.name_en, name_ar: surgery.name_ar, icon: surgery.icon } : null);

const appointmentRow = (a) => ({
    id: a.id,
    appointment_datetime: a.appointment_datetime,
    status: a.status,
    type: a.type,
    reason: a.reason,
    surgery: surgeryJson(a.SurgeryType),
});

// Every patient who has an appointment with this doctor, with visit counts
const listPatients = async (req, res) => {
    try {
        const appointments = await Appointment.findAll({
            where: { doctor_id: req.params.id },
            include: [Patient],
            order: [['appointment_datetime', 'ASC']],
        });

        const now = new Date();
        const byPatient = new Map();
        for (const a of appointments) {
            if (!a.Patient) continue;
            if (!byPatient.has(a.patient_id)) {
                const p = a.Patient;
                byPatient.set(a.patient_id, {
                    id: p.id,
                    first_name: p.first_name,
                    last_name: p.last_name,
                    phone_number: p.phone_number,
                    email: p.email,
                    date_of_birth: p.date_of_birth,
                    age: ageOn(p.date_of_birth, now),
                    appointments: 0,
                    completed: 0,
                    surgeries: 0,
                    last_visit: null,
                    next_visit: null,
                });
            }
            const entry = byPatient.get(a.patient_id);
            entry.appointments += 1;
            if (a.status === 'completed') entry.completed += 1;
            if (a.type === 'surgery' && a.status !== 'canceled') entry.surgeries += 1;
            if (a.status === 'canceled') continue;
            if (a.appointment_datetime < now) entry.last_visit = a.appointment_datetime;
            else if (!entry.next_visit) entry.next_visit = a.appointment_datetime;
        }

        const patients = [...byPatient.values()].sort((x, y) =>
            `${x.first_name} ${x.last_name}`.localeCompare(`${y.first_name} ${y.last_name}`));
        res.json(patients);
    } catch (error) {
        fail(res, error);
    }
};

// One patient's data and full history with this doctor: appointments, uploaded records and WhatsApp messages
const getPatientFile = async (req, res) => {
    try {
        const patient = await Patient.findByPk(req.params.patientId);
        const appointments = patient
            ? await Appointment.findAll({
                where: { doctor_id: req.params.id, patient_id: patient.id },
                include: [SurgeryType],
                order: [['appointment_datetime', 'DESC']],
            })
            : [];
        // A doctor can only open patients they have an appointment with
        if (!patient || !appointments.length) return res.status(404).json({ error: 'Patient not found' });

        const ids = appointments.map((a) => a.id);
        const [records, notifications] = await Promise.all([
            MedicalRecord.findAll({ where: { appointment_id: { [Op.in]: ids } }, order: [['uploaded_at', 'DESC']] }),
            NotificationLog.findAll({ where: { appointment_id: { [Op.in]: ids } }, order: [['created_at', 'DESC']] }),
        ]);

        res.json({
            patient: {
                id: patient.id,
                first_name: patient.first_name,
                last_name: patient.last_name,
                phone_number: patient.phone_number,
                email: patient.email,
                date_of_birth: patient.date_of_birth,
                age: ageOn(patient.date_of_birth, new Date()),
            },
            appointments: appointments.map((a) => ({
                ...appointmentRow(a),
                records: records.filter((r) => r.appointment_id === a.id).map((r) => ({
                    id: r.id, original_name: r.original_name, mime_type: r.mime_type, size: r.size, uploaded_at: r.uploaded_at,
                })),
            })),
            log: notifications.map((n) => ({
                id: n.id,
                appointment_id: n.appointment_id,
                created_at: n.created_at,
                appointment_status: n.appointment_status,
                message: n.message,
            })),
        });
    } catch (error) {
        fail(res, error);
    }
};

// Activity report for a day, week (Monday to Sunday) or month
const getReport = async (req, res) => {
    try {
        const range = reportRange(req.query.period, req.query.date);
        if (!range) return res.status(400).json({ error: 'period must be day, week or month and date must be YYYY-MM-DD' });

        const doctorId = req.params.id;
        const [appointments, earlier] = await Promise.all([
            Appointment.findAll({
                where: { doctor_id: doctorId, appointment_datetime: { [Op.gte]: range.start, [Op.lt]: range.end } },
                include: [Patient, SurgeryType],
                order: [['appointment_datetime', 'ASC']],
            }),
            // Patients seen before the period, so that "new patients" only counts first-time ones
            Appointment.findAll({
                where: { doctor_id: doctorId, appointment_datetime: { [Op.lt]: range.start } },
                attributes: ['patient_id'],
                group: ['patient_id'],
            }),
        ]);

        const seenBefore = new Set(earlier.map((a) => a.patient_id));
        const count = (status) => appointments.filter((a) => a.status === status).length;
        const patientIds = new Set(appointments.map((a) => a.patient_id));

        const byDay = new Map();
        for (const a of appointments) {
            const key = dateKey(new Date(a.appointment_datetime));
            const day = byDay.get(key) ?? { date: key, total: 0, surgeries: 0 };
            day.total += 1;
            if (a.type === 'surgery') day.surgeries += 1;
            byDay.set(key, day);
        }
        const days = [...byDay.values()];
        const busiest = days.reduce((best, day) => (!best || day.total > best.total ? day : best), null);

        const bySurgery = new Map();
        for (const a of appointments) {
            if (a.type !== 'surgery' || !a.SurgeryType || a.status === 'canceled') continue;
            const entry = bySurgery.get(a.surgery_type_id) ?? { ...surgeryJson(a.SurgeryType), count: 0 };
            entry.count += 1;
            bySurgery.set(a.surgery_type_id, entry);
        }

        res.json({
            period: range.period,
            from: range.from,
            to: range.to,
            generated_at: new Date(),
            totals: {
                all: appointments.length,
                pending: count('pending'),
                scheduled: count('scheduled'),
                completed: count('completed'),
                canceled: count('canceled'),
                consultations: appointments.filter((a) => a.type !== 'surgery').length,
                surgeries: appointments.filter((a) => a.type === 'surgery').length,
            },
            patients: {
                unique: patientIds.size,
                new: [...patientIds].filter((id) => !seenBefore.has(id)).length,
            },
            busiest_day: busiest,
            by_day: days,
            surgeries_by_type: [...bySurgery.values()].sort((a, b) => b.count - a.count),
            appointments: appointments.map((a) => ({
                ...appointmentRow(a),
                patient: a.Patient ? {
                    id: a.Patient.id,
                    first_name: a.Patient.first_name,
                    last_name: a.Patient.last_name,
                    phone_number: a.Patient.phone_number,
                    email: a.Patient.email,
                    age: ageOn(a.Patient.date_of_birth, new Date()),
                } : null,
            })),
        });
    } catch (error) {
        fail(res, error);
    }
};

module.exports = { listPatients, getPatientFile, getReport };
