const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const Appointment = require('../models/appointment');
const MedicalRecord = require('../models/medicalRecord');
const { requireRole } = require('../utils/authMiddleware');

const router = express.Router();

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads', 'records');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_TYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const upload = multer({
    storage: multer.diskStorage({
        destination: UPLOAD_DIR,
        filename: (req, file, cb) => cb(null, crypto.randomBytes(24).toString('hex')),
    }),
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (!ALLOWED_TYPES.has(file.mimetype)) {
            return cb(new Error('Unsupported file type'));
        }
        cb(null, true);
    },
});

// Only the doctor who owns the appointment (or an admin) may manage its records
const canManage = (user, doctorId) =>
    user.role === 'admin' || (user.role === 'doctor' && String(doctorId) === String(user.id));

// Checks access before the upload is written to disk
const loadManagedAppointment = async (req, res, next) => {
    try {
        const appointment = await Appointment.findByPk(req.params.appointmentId);
        if (!appointment) {
            return res.status(404).json({ error: 'Appointment not found' });
        }
        if (!canManage(req.user, appointment.doctor_id)) {
            return res.status(403).json({ error: 'Forbidden' });
        }
        req.appointment = appointment;
        next();
    } catch (error) {
        next(error);
    }
};

const uploadOne = (req, res, next) => upload.single('file')(req, res, (error) => {
    if (error) {
        const message = error.code === 'LIMIT_FILE_SIZE' ? 'File is larger than 10 MB' : error.message;
        return res.status(400).json({ error: message });
    }
    next();
});

const toJson = (record) => ({
    id: record.id,
    appointment_id: record.appointment_id,
    original_name: record.original_name,
    mime_type: record.mime_type,
    size: record.size,
    uploaded_at: record.uploaded_at,
});

router.get('/appointment/:appointmentId', requireRole('doctor'), loadManagedAppointment, async (req, res, next) => {
    try {
        const records = await MedicalRecord.findAll({
            where: { appointment_id: req.appointment.id },
            order: [['uploaded_at', 'DESC']],
        });
        res.json(records.map(toJson));
    } catch (error) {
        next(error);
    }
});

router.post('/appointment/:appointmentId', requireRole('doctor'), loadManagedAppointment, uploadOne, async (req, res, next) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }
    try {
        const record = await MedicalRecord.create({
            appointment_id: req.appointment.id,
            doctor_id: req.appointment.doctor_id,
            original_name: path.basename(req.file.originalname).slice(0, 255),
            stored_name: req.file.filename,
            mime_type: req.file.mimetype,
            size: req.file.size,
        });
        res.status(201).json(toJson(record));
    } catch (error) {
        next(error);
    }
});

// Loads a record and checks the caller may manage it
const loadRecord = (req, res, next) => requireRole('doctor')(req, res, async () => {
    try {
        const record = await MedicalRecord.findByPk(req.params.id);
        if (!record) {
            return res.status(404).json({ error: 'Record not found' });
        }
        if (!canManage(req.user, record.doctor_id)) {
            return res.status(403).json({ error: 'Forbidden' });
        }
        req.record = record;
        next();
    } catch (error) {
        next(error);
    }
});

// Files are never served statically; the download goes through this authenticated route
router.get('/:id/download', loadRecord, (req, res, next) => {
    res.setHeader('Content-Type', req.record.mime_type);
    res.download(path.join(UPLOAD_DIR, req.record.stored_name), req.record.original_name, (error) => {
        if (error && !res.headersSent) next(error);
    });
});

router.delete('/:id', loadRecord, async (req, res, next) => {
    try {
        await fs.promises.unlink(path.join(UPLOAD_DIR, req.record.stored_name)).catch(() => {});
        await req.record.destroy();
        res.json({ success: true });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
