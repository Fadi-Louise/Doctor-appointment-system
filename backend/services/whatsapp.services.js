const Appointment = require("../models/appointment");
const Doctor = require("../models/doctor");
const Patient = require("../models/patient");
const NotificationLog = require("../models/notificationLog");
const { normalizePhone, buildMessage, buildWaLink } = require("../utils/whatsapp");

const httpError = (status, message) => Object.assign(new Error(message), { status });

// Doctors message the patient; admins choose the recipient with ?to=
const resolveRecipientRole = (user, to) => {
    if (user.role === 'doctor') return 'patient';
    if (to === 'doctor' || to === 'patient') return to;
    throw httpError(400, "Admins must choose the recipient with ?to=doctor or ?to=patient");
};

const getWhatsAppLink = async (user, appointmentId, to, decision) => {
    const appointment = await Appointment.findByPk(appointmentId, {
        include: [Doctor, Patient],
    });
    if (!appointment) throw httpError(404, 'Appointment not found');

    const recipientRole = resolveRecipientRole(user, to);
    const recipient = recipientRole === 'doctor' ? appointment.Doctor : appointment.Patient;
    const phone = normalizePhone(recipient?.phone_number);
    if (!phone) throw httpError(422, 'The recipient has no usable phone number for WhatsApp');

    const outcome = decision === 'decline' && appointment.status === 'canceled' ? 'declined' : appointment.status;
    const message = buildMessage(outcome, appointment.appointment_datetime);

    await NotificationLog.create({
        appointment_id: appointment.id,
        sent_by_role: user.role,
        sent_by_id: user.id ?? null,
        recipient_role: recipientRole,
        recipient_phone: phone,
        appointment_status: appointment.status,
        message,
    });

    return buildWaLink(phone, message);
};

const getNotificationLog = () => NotificationLog.findAll({
    order: [['created_at', 'DESC']],
    limit: 200,
});

module.exports = { getWhatsAppLink, getNotificationLog };
