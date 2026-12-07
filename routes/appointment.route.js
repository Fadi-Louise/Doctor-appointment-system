const express = require("express");

const router = express.Router();

const {
    getAllAppointments,
    getAppointmentById,
    getAppointmentByDoctorId,
    getAppointmentByPatientId,
    getAppointmentByDate,
    getAppointmentByStatus,
    createAppointment,
    updateAppointment,
    deleteAppointment
} = require("../services/appointment.services");

const { getWhatsAppLink, getNotificationLog } = require("../services/whatsapp.services");
const { getAppointmentQr, verifyAppointment } = require("../services/qr.services");

const { AppointmentValidator } = require("../validators/appointmentValidator");

const { requireRole, requireOwner, requireAppointmentParticipant, idFrom } = require("../utils/authMiddleware");

// Getters for appointment
router.get("/", requireRole(), getAllAppointments);

// Opens a prefilled wa.me chat with the other participant and logs it
router.get("/whatsapp/:id", requireAppointmentParticipant, async (req, res, next) => {
    try {
        const link = await getWhatsAppLink(req.user, req.params.id, req.query.to);
        res.redirect(link);
    } catch (error) {
        if (error.status) return res.status(error.status).json({ error: error.message });
        next(error);
    }
});

router.get("/notifications", requireRole(), async (req, res, next) => {
    try {
        res.json(await getNotificationLog());
    } catch (error) {
        next(error);
    }
});

router.get("/id/:id", requireAppointmentParticipant, getAppointmentById);

// Check-in QR for participants, and the staff verify page it links to
router.get("/qr/:id", requireAppointmentParticipant, getAppointmentQr);
router.get("/verify/:token", requireRole('doctor'), verifyAppointment);

router.get("/doctor/:doctor_id", requireOwner(['doctor', req => req.params.doctor_id]), getAppointmentByDoctorId);

router.get("/patient/:patient_id", requireOwner(['patient', req => req.params.patient_id]), getAppointmentByPatientId);

router.get("/status/:status", requireRole(), getAppointmentByStatus);

router.get("/date/:appointment_datetime", requireRole(), getAppointmentByDate);

// Create, update and delete

// Create for doctor
router.post("/drCreate", requireOwner(['doctor', req => req.body.doctor_id]), AppointmentValidator, createAppointment);
router.get("/drCreate/:drID", requireOwner(['doctor', idFrom]), (req, res) => {
    res.render("drCreateAppointment", { doctor_id: req.params.drID });
});

// Create for admin or patient (patient can only book for themselves)
router.post("/create", requireOwner(['patient', req => req.body.patient_id]), AppointmentValidator, createAppointment);
router.get("/create", requireRole('patient'), (req, res) => {
    res.render("createAppointment");
});


// Update for patient, doctor or admin: the caller must be a participant
router.put("/updateForPatient", requireAppointmentParticipant, AppointmentValidator, updateAppointment);
router.put("/updateForDoctor", requireAppointmentParticipant, AppointmentValidator, updateAppointment);
router.put("/update", requireAppointmentParticipant, AppointmentValidator, updateAppointment);

router.post("/update", requireAppointmentParticipant, AppointmentValidator, updateAppointment);
router.get("/update/:id", requireAppointmentParticipant, (req, res) => {
    res.render("updateAppointment", {id: req.params.id});
});

// Delete is admin-only
router.delete("/delete/:id", requireRole(), deleteAppointment);
router.post("/delete/:id", requireRole(), deleteAppointment);
module.exports = router;
module.exports = router;