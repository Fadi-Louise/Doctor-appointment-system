const Appointment = require("../models/appointment");
const Doctor = require("../models/doctor");
const Patient = require("../models/patient");
const HospitalPhoto = require("../models/hospitalPhoto");
const NotificationLog = require("../models/notificationLog");
const { normalizePhone, buildMessage, buildMessageParts, joinMessage, buildWaLink } = require("../utils/whatsapp");

const httpError = (status, message) => Object.assign(new Error(message), { status });
const MAX_NOTE = 1000;

// Doctors message the patient; admins choose the recipient with ?to=
const resolveRecipientRole = (user, to) => {
    if (user.role === 'doctor') return 'patient';
    if (to === 'doctor' || to === 'patient') return to;
    throw httpError(400, "Admins must choose the recipient with ?to=doctor or ?to=patient");
};

const loadAppointment = async (appointmentId) => {
    const appointment = await Appointment.findByPk(appointmentId, { include: [Doctor, Patient] });
    if (!appointment) throw httpError(404, 'Appointment not found');
    return appointment;
};

const outcomeFor = (appointment, decision) =>
    decision === 'decline' && appointment.status === 'canceled' ? 'declined' : appointment.status;

const recipientPhone = (appointment, recipientRole) => {
    const recipient = recipientRole === 'doctor' ? appointment.Doctor : appointment.Patient;
    const phone = normalizePhone(recipient?.phone_number);
    if (!phone) throw httpError(422, 'The recipient has no usable phone number for WhatsApp');
    return phone;
};

const logNotice = (user, appointment, recipientRole, phone, message) => NotificationLog.create({
    appointment_id: appointment.id,
    sent_by_role: user.role,
    sent_by_id: user.id ?? null,
    recipient_role: recipientRole,
    recipient_phone: phone,
    appointment_status: appointment.status,
    message,
});

const getWhatsAppLink = async (user, appointmentId, to, decision) => {
    const appointment = await loadAppointment(appointmentId);
    const recipientRole = resolveRecipientRole(user, to);
    const phone = recipientPhone(appointment, recipientRole);
    const message = buildMessage(outcomeFor(appointment, decision), appointment.appointment_datetime, appointment.Doctor);
    await logNotice(user, appointment, recipientRole, phone, message);
    return buildWaLink(phone, message);
};

// The standard Arabic and English text the doctor can edit before sending
const getNoticeDraft = async (appointmentId, decision) => {
    const appointment = await loadAppointment(appointmentId);
    return buildMessageParts(outcomeFor(appointment, decision), appointment.appointment_datetime, appointment.Doctor);
};

// Builds the link for a doctor-written message (Arabic and English) with an optional picture, and logs it.
// imageUrl must already be a public URL (an uploaded notice image or a hospital gallery photo).
const sendCustomNotice = async (user, appointmentId, { to, message_en, message_ar, imageUrl }) => {
    const en = String(message_en ?? '').trim();
    const ar = String(message_ar ?? '').trim();
    if (!en && !ar) throw httpError(400, 'Write the message in Arabic or English');
    if (en.length > MAX_NOTE || ar.length > MAX_NOTE) throw httpError(400, `Each message can be at most ${MAX_NOTE} characters`);

    const appointment = await loadAppointment(appointmentId);
    const recipientRole = resolveRecipientRole(user, to);
    const phone = recipientPhone(appointment, recipientRole);
    const message = joinMessage({ ar, en, imageUrl });
    await logNotice(user, appointment, recipientRole, phone, message);
    return { link: buildWaLink(phone, message), message };
};

const galleryPhotoUrl = async (id, baseUrl) => {
    if (!id) return null;
    const photo = await HospitalPhoto.findByPk(id, { attributes: ['id'] });
    if (!photo) throw httpError(400, 'Hospital photo not found');
    return `${baseUrl}/api/public/hospital-photos/${photo.id}/file`;
};

const getNotificationLog = () => NotificationLog.findAll({
    order: [['created_at', 'DESC']],
    limit: 200,
});

module.exports = { getWhatsAppLink, getNoticeDraft, sendCustomNotice, galleryPhotoUrl, getNotificationLog };
