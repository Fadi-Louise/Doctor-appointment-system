const { DataTypes } = require('sequelize');
const db = require('../db/configSqlz');
const Specialty = require('./specialty');

const SurgeryType = db.define('SurgeryType', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    specialty_id: { type: DataTypes.INTEGER, allowNull: false },
    slug: { type: DataTypes.STRING(80), allowNull: false, unique: true },
    icon: { type: DataTypes.STRING(16), allowNull: true },
    name_en: { type: DataTypes.STRING(150), allowNull: false },
    name_ar: { type: DataTypes.STRING(150), allowNull: false },
    summary_en: { type: DataTypes.TEXT, allowNull: false },
    summary_ar: { type: DataTypes.TEXT, allowNull: false },
    anesthesia_en: { type: DataTypes.STRING(120), allowNull: false },
    anesthesia_ar: { type: DataTypes.STRING(120), allowNull: false },
    preparation_en: { type: DataTypes.TEXT, allowNull: false },
    preparation_ar: { type: DataTypes.TEXT, allowNull: false },
    recovery_en: { type: DataTypes.TEXT, allowNull: false },
    recovery_ar: { type: DataTypes.TEXT, allowNull: false },
    duration_minutes: { type: DataTypes.INTEGER, allowNull: false },
    hospital_stay_days: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
}, {
    tableName: 'surgery_types',
    timestamps: false,
});

SurgeryType.belongsTo(Specialty, { foreignKey: 'specialty_id' });

module.exports = SurgeryType;
