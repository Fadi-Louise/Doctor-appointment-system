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

const canTransition = (from, to) => from === to || TRANSITIONS[from].includes(to);

// A doctor's answer to a pending request
const DECISION_STATUSES = { accept: 'scheduled', decline: 'canceled' };

const statusForDecision = (decision) => DECISION_STATUSES[decision];

// Appointments are booked to whole seconds, because MySQL DATETIME drops milliseconds
const toSlot = (value) => {
    const date = new Date(value);
    return new Date(Math.floor(date.getTime() / 1000) * 1000);
};

module.exports = {
    ACTIVE_STATUSES,
    CREATABLE_STATUSES,
    canTransition,
    statusForDecision,
    toSlot,
};
