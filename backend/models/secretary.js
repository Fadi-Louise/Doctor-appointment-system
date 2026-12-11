const { DataTypes } = require('sequelize');
const db = require('../db/configSqlz');
const bcrypt = require('bcrypt');

const Secretary = db.define('Secretary', {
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
  username: {
    type: DataTypes.STRING(40),
    allowNull: false,
    unique: true,
  },
  password: {
    type: DataTypes.STRING(200),
    allowNull: false,
  },
}, {
  tableName: 'secretaries',
  timestamps: false,
  hooks: {
    beforeCreate: async (secretary) => {
      secretary.password = await bcrypt.hash(secretary.password, await bcrypt.genSalt());
    },
    beforeUpdate: async (secretary) => {
      if (secretary.changed('password')) {
        secretary.password = await bcrypt.hash(secretary.password, await bcrypt.genSalt());
      }
    },
  },
});

Secretary.prototype.toJSON = function () {
  const values = { ...this.get() };
  delete values.password;
  return values;
};

module.exports = Secretary;
