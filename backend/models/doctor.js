const { DataTypes } = require('sequelize');
const db = require("../db/configSqlz");
const bcrypt = require('bcrypt');

const Address = require('./address');
const { uniqueSlug, doctorSlugBase } = require('../utils/slug');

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

  email: {
    type: DataTypes.STRING(150),
    allowNull: false,
    validate: {
      isEmail: true,
    },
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
      },
      beforeUpdate: async (doctor) => {
        if (doctor.changed('password')) {
          const salt = await bcrypt.genSalt();
          doctor.password = await bcrypt.hash(doctor.password, salt);
        }
      }
    },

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
