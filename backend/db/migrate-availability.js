// One-time migration: adds doctor_availability (the hours each doctor opens for booking).
// Doctors who have no hours yet get Monday to Friday, 09:00 to 17:00, 30-minute visits as a starting point.
// Safe to run more than once. Usage: node db/migrate-availability.js
require('dotenv').config();
const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  { host: process.env.DB_HOST, port: process.env.DB_PORT, dialect: 'mysql', logging: false }
);

const migrate = async () => {
  await sequelize.authenticate();

  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS doctor_availability (
      id INT NOT NULL AUTO_INCREMENT,
      doctor_id INT NOT NULL,
      weekday TINYINT NOT NULL,
      start_time TIME NOT NULL,
      end_time TIME NOT NULL,
      slot_minutes INT NOT NULL DEFAULT 30,
      PRIMARY KEY (id),
      KEY doctor_availability_doctor_day_idx (doctor_id, weekday),
      CONSTRAINT doctor_availability_doctor_fk FOREIGN KEY (doctor_id) REFERENCES doctors (id) ON DELETE CASCADE ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const [, meta] = await sequelize.query(`
    INSERT INTO doctor_availability (doctor_id, weekday, start_time, end_time, slot_minutes)
    SELECT d.id, w.weekday, '09:00:00', '17:00:00', 30
    FROM doctors d
    CROSS JOIN (SELECT 1 AS weekday UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5) w
    WHERE NOT EXISTS (SELECT 1 FROM doctor_availability a WHERE a.doctor_id = d.id)
  `);
  console.log(`Seeded ${meta} default opening periods`);
  console.log('Availability migration complete');
};

migrate()
  .catch((error) => {
    console.error('Migration failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
