const { DataTypes } = require('sequelize');
const db = require('../db/configSqlz');

const DoctorAvailability = db.define('DoctorAvailability', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    doctor_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    weekday: {
        type: DataTypes.TINYINT,
        allowNull: false,
    },
    start_time: {
        type: DataTypes.TIME,
        allowNull: false,
    },
    end_time: {
        type: DataTypes.TIME,
        allowNull: false,
    },
    slot_minutes: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 30,
    },
}, {
    tableName: 'doctor_availability',
    timestamps: false,
});

module.exports = DoctorAvailability;
