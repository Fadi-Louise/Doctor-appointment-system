const express = require("express");

const router = express.Router();

const {
    getAllAppointments,
    getAppointmentById,
    getAppointmentByDoctorId,
    getAppointmentByDate,
    getAppointmentByStatus,
    createAppointment,
    updateAppointment,
    decideAppointment,
    deleteAppointment
} = require("../services/appointment.services");

const { getWhatsAppLink, getNotificationLog } = require("../services/whatsapp.services");
const { getAppointmentQr, verifyAppointment } = require("../services/qr.services");

const { AppointmentValidator } = require("../validators/appointmentValidator");

const { requireRole, requireOwner, requireAppointmentParticipant } = require("../utils/authMiddleware");

// Getters for appointment
router.get("/", requireRole(), getAllAppointments);

// Opens a prefilled wa.me chat with the other participant and logs it
router.get("/whatsapp/:id", requireAppointmentParticipant, async (req, res, next) => {
    try {
        const link = await getWhatsAppLink(req.user, req.params.id, req.query.to, req.query.decision);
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

// Check-in QR for participants, and the JSON endpoint the staff verify page calls
router.get("/qr/:id", requireAppointmentParticipant, getAppointmentQr);
router.get("/verify/:token", requireRole('doctor'), verifyAppointment);

router.get("/doctor/:doctor_id", requireOwner(['doctor', req => req.params.doctor_id]), getAppointmentByDoctorId);

router.get("/status/:status", requireRole(), getAppointmentByStatus);

router.get("/date/:appointment_datetime", requireRole(), getAppointmentByDate);

// Create, update and delete

// Create for doctor
router.post("/drCreate", requireOwner(['doctor', req => req.body.doctor_id]), AppointmentValidator, createAppointment);

// Create for admin (patients book through the public booking page)
router.post("/create", requireRole(), AppointmentValidator, createAppointment);


// Update for doctor or admin: the caller must be a participant
router.put("/update", requireAppointmentParticipant, AppointmentValidator, updateAppointment);

router.post("/update", requireAppointmentParticipant, AppointmentValidator, updateAppointment);

// Doctor accepts or declines a pending request (admins can also act on it)
router.put("/:id/decision", requireAppointmentParticipant, decideAppointment);

// Delete is admin-only
router.delete("/delete/:id", requireRole(), deleteAppointment);
router.post("/delete/:id", requireRole(), deleteAppointment);
module.exports = router;