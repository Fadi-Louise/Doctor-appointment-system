const { DataTypes } = require('sequelize');
const db = require("../db/configSqlz");
const bcrypt = require('bcrypt');

const Address = require('./address');
const { uniqueSlug, doctorSlugBase, doctorUsernameBase } = require('../utils/slug');

const Doctor = db.define('Doctor', {

  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },

  first_name: {
    type: DataTypes.STRING(200),
    allowNull: false,
  },

  last_name: {
    type: DataTypes.STRING(200),
    allowNull: false,
  },

  // Optional Arabic versions shown when the site language is Arabic
  first_name_ar: {
    type: DataTypes.STRING(200),
    allowNull: true,
  },

  last_name_ar: {
    type: DataTypes.STRING(200),
    allowNull: true,
  },

  degrees_ar: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },

  bio_ar: {
    type: DataTypes.TEXT,
    allowNull: true,
  },

  email: {
    type: DataTypes.STRING(150),
    allowNull: false,
    validate: {
      isEmail: true,
    },
  },

  // Sign-in name; stored lowercase and unique. Defaults to first.last on create.
  username: {
    type: DataTypes.STRING(40),
    allowNull: true,
    unique: true,
  },

  phone_number: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },

  date_of_birth: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },

  password: {
    type: DataTypes.STRING(200),
    allowNull: false,
  },

  clinic_address_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

  // Public booking URL: /book/:slug. Set once on create so links stay stable.
  slug: {
    type: DataTypes.STRING(120),
    allowNull: true,
    unique: true,
  },

  degrees: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },

  bio: {
    type: DataTypes.TEXT,
    allowNull: true,
  },

  // Stored file name under uploads/doctor-photos; null until a photo is uploaded
  photo_name: {
    type: DataTypes.STRING(80),
    allowNull: true,
  },

},

  {
    // Checking to hash before inserting into database
    
    hooks: {
      beforeCreate: async (doctor) => {
        if (doctor.password) {
          const salt = await bcrypt.genSalt();
          doctor.password = await bcrypt.hash(doctor.password, salt);
        }
        if (!doctor.slug) {
          doctor.slug = await uniqueSlug(doctorSlugBase(doctor.first_name, doctor.last_name),
            async (candidate) => !!(await Doctor.findOne({ where: { slug: candidate } })));
        }
        if (!doctor.username) {
          doctor.username = await uniqueSlug(doctorUsernameBase(doctor.first_name, doctor.last_name),
            async (candidate) => !!(await Doctor.findOne({ where: { username: candidate } })));
        }
      },
      beforeUpdate: async (doctor) => {
        if (doctor.changed('password')) {
          const salt = await bcrypt.genSalt();
          doctor.password = await bcrypt.hash(doctor.password, salt);
        }
      }
    },

    tableName: 'doctors',
    timestamps: false,
  });

Doctor.prototype.toJSON = function () {
  const values = { ...this.get() };
  delete values.password;
  return values;
};

// Establishing the foreign keys
Doctor.belongsTo(Address, { foreignKey: 'clinic_address_id' });


module.exports = Doctor;
