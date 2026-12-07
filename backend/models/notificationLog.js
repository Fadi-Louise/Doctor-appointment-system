const { DataTypes } = require('sequelize');
const db = require("../db/configSqlz");

// Records every WhatsApp link that was generated for a recipient
const NotificationLog = db.define("NotificationLog", {

    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },

    appointment_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },

    sent_by_role: {
        type: DataTypes.STRING(20),
        allowNull: false,
    },

    // Null when an admin sends the link; admin tokens carry no user id
    sent_by_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },

    recipient_role: {
        type: DataTypes.STRING(20),
        allowNull: false,
    },

    recipient_phone: {
        type: DataTypes.STRING(20),
        allowNull: false,
    },

    appointment_status: {
        type: DataTypes.STRING(20),
        allowNull: true,
    },

    message: {
        type: DataTypes.TEXT,
        allowNull: false,
    },

    created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
    },
}, {
    tableName: 'notification_logs',
    timestamps: false,
});

module.exports = NotificationLog;
