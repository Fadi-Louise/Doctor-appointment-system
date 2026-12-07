// A doctor's weekly opening hours. Weekdays follow Date#getDay (0 = Sunday ... 6 = Saturday).
const SLOT_LENGTHS = [10, 15, 20, 30, 45, 60, 90, 120];
const MAX_WINDOWS = 28;
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/;

const pad = (n) => String(n).padStart(2, '0');

// "HH:MM" (or "HH:MM:SS") -> minutes since midnight, or null when invalid
const toMinutes = (value) => {
    const match = TIME_PATTERN.exec(String(value));
    return match ? Number(match[1]) * 60 + Number(match[2]) : null;
};

const toTime = (minutes) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

// Checks and normalizes the windows a doctor submits. Returns { windows } or { error }.
const normalizeWindows = (input) => {
    if (!Array.isArray(input)) return { error: 'windows must be a list' };
    if (input.length > MAX_WINDOWS) return { error: `At most ${MAX_WINDOWS} opening periods are allowed` };

    const windows = [];
    for (const item of input) {
        const weekday = Number(item?.weekday);
        const slotMinutes = Number(item?.slot_minutes);
        const start = toMinutes(item?.start_time);
        const end = toMinutes(item?.end_time);

        if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) return { error: 'Each period needs a valid day of the week' };
        if (start === null || end === null) return { error: 'Times must be in the format HH:MM' };
        if (end <= start) return { error: 'Each period must end after it starts' };
        if (!SLOT_LENGTHS.includes(slotMinutes)) return { error: `Appointment length must be one of ${SLOT_LENGTHS.join(', ')} minutes` };
        if (end - start < slotMinutes) return { error: 'Each period must be at least one appointment long' };

        windows.push({ weekday, start_time: toTime(start), end_time: toTime(end), slot_minutes: slotMinutes });
    }

    windows.sort((a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time));
    for (let i = 1; i < windows.length; i += 1) {
        const previous = windows[i - 1];
        if (previous.weekday === windows[i].weekday && windows[i].start_time < previous.end_time) {
            return { error: 'Opening periods on the same day must not overlap' };
        }
    }
    return { windows };
};

// Start times ("HH:MM") a doctor offers on a weekday
const slotsForWeekday = (windows, weekday) => {
    const slots = new Set();
    for (const window of windows) {
        if (window.weekday !== weekday) continue;
        const end = toMinutes(window.end_time);
        for (let at = toMinutes(window.start_time); at + window.slot_minutes <= end; at += window.slot_minutes) {
            slots.add(toTime(at));
        }
    }
    return [...slots].sort();
};

// Weekday of a "YYYY-MM-DD" calendar date
const weekdayOf = (dateString) => {
    const [year, month, day] = dateString.split('-').map(Number);
    return new Date(year, month - 1, day).getDay();
};

// Whether a Date (in the server's local time) is exactly one of the doctor's open slots
const isOpenSlot = (windows, when) =>
    slotsForWeekday(windows, when.getDay()).includes(`${pad(when.getHours())}:${pad(when.getMinutes())}`)
    && when.getSeconds() === 0;

const dateKey = (when) => `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}`;
const timeKey = (when) => `${pad(when.getHours())}:${pad(when.getMinutes())}`;

// Slots of a "YYYY-MM-DD" day that are already over at "now"
const passedSlots = (slots, date, now) => {
    const [year, month, day] = date.split('-').map(Number);
    return slots.filter((slot) => {
        const [hours, minutes] = slot.split(':').map(Number);
        return new Date(year, month - 1, day, hours, minutes) <= now;
    });
};

// First day after "date" (within horizonDays) with a slot that is neither booked nor over. bookedByDate: { 'YYYY-MM-DD': ['HH:MM'] }
const nextOpenDate = (windows, bookedByDate, date, now, horizonDays = 60) => {
    const [year, month, day] = date.split('-').map(Number);
    for (let offset = 1; offset <= horizonDays; offset += 1) {
        const candidate = new Date(year, month - 1, day + offset);
        const key = dateKey(candidate);
        const taken = new Set(bookedByDate[key] ?? []);
        const over = new Set(passedSlots(slotsForWeekday(windows, candidate.getDay()), key, now));
        if (slotsForWeekday(windows, candidate.getDay()).some((slot) => !taken.has(slot) && !over.has(slot))) return key;
    }
    return null;
};

module.exports = {
    SLOT_LENGTHS,
    MAX_WINDOWS,
    toMinutes,
    normalizeWindows,
    slotsForWeekday,
    weekdayOf,
    isOpenSlot,
    dateKey,
    timeKey,
    passedSlots,
    nextOpenDate,
};
