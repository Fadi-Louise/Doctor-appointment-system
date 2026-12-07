// Statuses that hold a doctor's time slot
const ACTIVE_STATUSES = ['pending', 'scheduled'];

// Statuses a new appointment may start in
const CREATABLE_STATUSES = ['pending', 'scheduled'];

// Allowed status changes. Staying on the same status is always allowed.
const TRANSITIONS = {
    pending: ['scheduled', 'canceled'],
    scheduled: ['completed', 'canceled'],
    completed: [],
    canceled: [],
};

// Patients may only cancel; doctors and admins can use any allowed transition
const PATIENT_ALLOWED_STATUSES = ['canceled'];

const canTransition = (from, to) => from === to || TRANSITIONS[from].includes(to);

// Appointments are booked to whole seconds, because MySQL DATETIME drops milliseconds
const toSlot = (value) => {
    const date = new Date(value);
    return new Date(Math.floor(date.getTime() / 1000) * 1000);
};

module.exports = {
    ACTIVE_STATUSES,
    CREATABLE_STATUSES,
    PATIENT_ALLOWED_STATUSES,
    canTransition,
    toSlot,
};
