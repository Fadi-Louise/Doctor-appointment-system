const { DataTypes } = require('sequelize');
const db = require("../db/configSqlz");

// Security-relevant events. Stores ids and actions only, never patient details.
const AuditLog = db.define("AuditLog", {

    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },

    actor_role: {
        type: DataTypes.STRING(20),
        allowNull: true,
    },

    actor_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },

    action: {
        type: DataTypes.STRING(60),
        allowNull: false,
    },

    target_type: {
        type: DataTypes.STRING(40),
        allowNull: true,
    },

    target_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },

    outcome: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'success',
    },

    ip: {
        type: DataTypes.STRING(45),
        allowNull: true,
    },

    created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
    },
}, {
    tableName: 'audit_logs',
    timestamps: false,
});

module.exports = AuditLog;
