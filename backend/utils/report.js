const { dateKey } = require('./availability');

const parseDate = (value) => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.getMonth() === month - 1 ? date : null;
};

// Day, week (Monday to Sunday) or month containing "value" (YYYY-MM-DD). Returns null for bad input.
// start is inclusive and end exclusive, in the server's local time; from/to are the inclusive calendar days.
const reportRange = (period, value) => {
    const base = parseDate(value);
    if (!base || !['day', 'week', 'month'].includes(period)) return null;

    let start;
    let end;
    if (period === 'day') {
        start = base;
        end = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 1);
    } else if (period === 'week') {
        const sinceMonday = (base.getDay() + 6) % 7;
        start = new Date(base.getFullYear(), base.getMonth(), base.getDate() - sinceMonday);
        end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
    } else {
        start = new Date(base.getFullYear(), base.getMonth(), 1);
        end = new Date(base.getFullYear(), base.getMonth() + 1, 1);
    }
    const last = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 1);
    return { period, start, end, from: dateKey(start), to: dateKey(last) };
};

// Age in whole years on a given day; date_of_birth is "YYYY-MM-DD"
const ageOn = (dateOfBirth, now) => {
    const birth = parseDate(String(dateOfBirth ?? '').slice(0, 10));
    if (!birth) return null;
    let age = now.getFullYear() - birth.getFullYear();
    const hadBirthday = now.getMonth() > birth.getMonth()
        || (now.getMonth() === birth.getMonth() && now.getDate() >= birth.getDate());
    if (!hadBirthday) age -= 1;
    return age;
};

module.exports = { reportRange, ageOn };
