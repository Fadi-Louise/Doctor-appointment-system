const { DataTypes } = require('sequelize');
const db = require('../db/configSqlz');

// Photos of the hospital shown in the public gallery. Files live in uploads/hospital-photos.
const HospitalPhoto = db.define('HospitalPhoto', {

  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },

  caption: {
    type: DataTypes.STRING(200),
    allowNull: true,
  },

  stored_name: {
    type: DataTypes.STRING(80),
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
  tableName: 'hospital_photos',
  timestamps: false,
});

module.exports = HospitalPhoto;
