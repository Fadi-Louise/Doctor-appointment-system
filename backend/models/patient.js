const { DataTypes } = require('sequelize');
const db = require("../db/configSqlz");
const Address = require('./address'); 
const bcrypt = require('bcrypt');

const Patient = db.define('Patient', {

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

  // Optional for guests; when given it must be a valid email
  email: {
    type: DataTypes.STRING(150),
    allowNull: true,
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

  // Null for guests who booked without an account; they cannot log in
  password: {
    type: DataTypes.STRING(200),
    allowNull: true,
  },

  // Null for guests, who do not give an address when booking
  address_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  
}, {
  tableName: 'patients',
  // Checking to hash before inserting into database
  
  hooks: {
    beforeCreate: async (patient) => {
      if (patient.password) {
        const salt = await bcrypt.genSalt();
        patient.password = await bcrypt.hash(patient.password, salt);
      }
    },
    beforeUpdate: async (patient) => {
      if (patient.changed('password')) {
        const salt = await bcrypt.genSalt();
        patient.password = await bcrypt.hash(patient.password, salt);
      }
    }
  },
  timestamps: false,
});

// Never send the password hash in API responses
Patient.prototype.toJSON = function () {
  const values = { ...this.get() };
  delete values.password;
  return values;
};

// Establishing the foreign key
Patient.belongsTo(Address, { foreignKey: 'address_id' });


module.exports = Patient;
