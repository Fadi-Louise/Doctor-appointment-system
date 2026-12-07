const DoctorAvailability = require('../models/doctorAvailability');
const { normalizeWindows } = require('../utils/availability');
const { audit } = require('../utils/audit');

const toWindow = (row) => ({
    weekday: row.weekday,
    start_time: String(row.start_time).slice(0, 5),
    end_time: String(row.end_time).slice(0, 5),
    slot_minutes: row.slot_minutes,
});

// A doctor's opening hours as plain objects, ordered by day and time
const loadWindows = async (doctorId, transaction) => {
    const rows = await DoctorAvailability.findAll({
        where: { doctor_id: doctorId },
        order: [['weekday', 'ASC'], ['start_time', 'ASC']],
        transaction,
    });
    return rows.map(toWindow);
};

const getAvailability = async (req, res) => {
    try {
        res.json({ windows: await loadWindows(req.params.id) });
    } catch (error) {
        console.error(error);
        if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
    }
};

// Replaces the doctor's whole weekly schedule
const saveAvailability = async (req, res) => {
    const { windows, error } = normalizeWindows(req.body.windows);
    if (error) return res.status(400).json({ error });

    try {
        const doctorId = Number(req.params.id);
        await DoctorAvailability.sequelize.transaction(async (t) => {
            await DoctorAvailability.destroy({ where: { doctor_id: doctorId }, transaction: t });
            if (windows.length) {
                await DoctorAvailability.bulkCreate(
                    windows.map((window) => ({ ...window, doctor_id: doctorId })),
                    { transaction: t }
                );
            }
        });
        await audit(req, 'doctor.availability.update', { actor: req.user, target: { type: 'doctor', id: doctorId } });
        res.json({ windows });
    } catch (err) {
        console.error(err);
        if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
    }
};

module.exports = { loadWindows, getAvailability, saveAvailability };
