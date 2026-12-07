const { Sequelize } = require('sequelize');
require('dotenv').config();

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    dialect: 'mysql',
  }
);

(async () => {
  try {
    await sequelize.authenticate();
    console.log('Connected to the database');
  } catch (error) {
    console.error('Database connection failed:', error);
  }
})();

// The schema is provided by database/hospital_booking.sql (and db/migrate-hospital.js for existing databases), so sync is opt-in.
if (process.env.DB_SYNC === 'true') {
  sequelize.sync()
    .then(() => console.log('Sequelize models synchronized with the database'))
    .catch((error) => console.error('Sequelize sync failed:', error.message));
}

module.exports = sequelize;