const { DataTypes } = require('sequelize');
const db = require('../db/configSqlz');

const MedicalRecord = db.define('MedicalRecord', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    appointment_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    doctor_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    original_name: {
        type: DataTypes.STRING(255),
        allowNull: false,
    },
    stored_name: {
        type: DataTypes.STRING(64),
        allowNull: false,
    },
    mime_type: {
        type: DataTypes.STRING(100),
        allowNull: false,
    },
    size: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    uploaded_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
    },
}, {
    tableName: 'medical_records',
    timestamps: false,
});

module.exports = MedicalRecord;
