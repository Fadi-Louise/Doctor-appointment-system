// Builds manual wa.me links. No WhatsApp API is called; the user sends the message from their own WhatsApp.

const STATUS_TEXT = {
    pending: (date) => `Appointment request for ${date}.`,
    scheduled: (date) => `Your appointment on ${date} is confirmed.`,
    canceled: (date) => `Your appointment on ${date} was canceled.`,
    // A declined booking request is stored as canceled; this key gives the patient the accurate wording
    declined: (date) => `Your appointment request for ${date} could not be accepted.`,
    completed: (date) => `Your appointment on ${date} is marked as completed.`,
};

// Returns digits only in international form, or null when the number cannot be used
const normalizePhone = (raw, countryCode = process.env.DEFAULT_COUNTRY_CODE) => {
    let digits = String(raw ?? '').replace(/\D/g, '');
    if (digits.startsWith('00')) digits = digits.slice(2);

    const cc = String(countryCode ?? '').replace(/\D/g, '');
    // 8-digit numbers are local, so they need the default country code
    if (digits.length === 8) {
        if (!cc) return null;
        digits = cc + digits;
    }

    return digits.length >= 8 && digits.length <= 15 ? digits : null;
};

const buildMessage = (status, appointmentDatetime) => {
    const date = new Date(appointmentDatetime).toLocaleString('en-GB');
    const build = STATUS_TEXT[status] ?? STATUS_TEXT.pending;
    return build(date);
};

const buildWaLink = (phone, text) => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;

module.exports = { normalizePhone, buildMessage, buildWaLink };
