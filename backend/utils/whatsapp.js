// Builds manual wa.me links. No WhatsApp API is called; the user sends the message from their own WhatsApp.
// Every message is written in Arabic and English so the patient can read whichever they prefer.

const STATUS_TEXT = {
    pending: {
        en: (date) => `Appointment request for ${date}.`,
        ar: (date) => `تم استلام طلب موعدك بتاريخ ${date}.`,
    },
    scheduled: {
        en: (date) => `Your appointment on ${date} is confirmed.`,
        ar: (date) => `تم تأكيد موعدك بتاريخ ${date}.`,
    },
    canceled: {
        en: (date) => `Your appointment on ${date} was canceled.`,
        ar: (date) => `تم إلغاء موعدك بتاريخ ${date}.`,
    },
    // A declined booking request is stored as canceled; this key gives the patient the accurate wording
    declined: {
        en: (date) => `Your appointment request for ${date} could not be accepted. Please choose another time on our website.`,
        ar: (date) => `نعتذر، لم نتمكن من قبول طلب موعدك بتاريخ ${date}. يرجى اختيار وقت آخر عبر موقعنا.`,
    },
    completed: {
        en: (date) => `Your appointment on ${date} is marked as completed.`,
        ar: (date) => `تم تسجيل موعدك بتاريخ ${date} كمكتمل.`,
    },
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

const localizedDoctorName = (doctor, language) => {
    const first = language === 'ar'
        ? doctor?.first_name_ar || doctor?.first_name
        : doctor?.first_name;
    const last = language === 'ar'
        ? doctor?.last_name_ar || doctor?.last_name
        : doctor?.last_name;
    return [first, last].map((part) => String(part ?? '').trim()).filter(Boolean).join(' ');
};

const withHospitalSignature = (message, doctor, language) => {
    const name = localizedDoctorName(doctor, language);
    const signature = language === 'ar'
        ? [name ? `الدكتور ${name}` : null, 'الطبي الجراحي']
        : [name ? `Dr. ${name}` : null, 'Medico Surgical Hospital'];
    return `${message}\n\n${signature.filter(Boolean).join('\n')}`;
};

// The standard message for a status in both languages: { en, ar }
const buildMessageParts = (status, appointmentDatetime, doctor) => {
    const when = new Date(appointmentDatetime);
    const texts = STATUS_TEXT[status] ?? STATUS_TEXT.pending;
    return {
        en: withHospitalSignature(texts.en(when.toLocaleString('en-GB')), doctor, 'en'),
        ar: withHospitalSignature(texts.ar(when.toLocaleString('ar-EG')), doctor, 'ar'),
    };
};

// Arabic first, then English, then an optional picture link (WhatsApp shows a preview for public image links)
const joinMessage = ({ ar, en, imageUrl }) =>
    [ar?.trim(), en?.trim(), imageUrl ? imageUrl : null].filter(Boolean).join('\n\n');

const buildMessage = (status, appointmentDatetime, doctor) =>
    joinMessage(buildMessageParts(status, appointmentDatetime, doctor));

const buildWaLink = (phone, text) => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;

module.exports = { normalizePhone, buildMessage, buildMessageParts, joinMessage, buildWaLink };
