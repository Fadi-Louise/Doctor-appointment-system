// One-time migration for an existing database to the hospital schema (database/hospital_booking.sql).
// Safe to run more than once. Usage: node db/migrate-hospital.js
// It never deletes doctor, patient or appointment rows. Duplicate doctor emails stop the run so they can be fixed by hand.
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Sequelize, QueryTypes } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  { host: process.env.DB_HOST, port: process.env.DB_PORT, dialect: 'mysql', logging: false }
);

const SCHEMA_FILE = path.join(__dirname, '..', '..', 'database', 'hospital_booking.sql');
const TABLES = [
  'addresses', 'specialties', 'doctors', 'doctor_specialties', 'patients',
  'appointments', 'medical_records', 'hospital_photos', 'audit_logs', 'notification_logs',
];

const scalar = async (sql, replacements = []) => {
  const [row] = await sequelize.query(sql, { replacements, type: QueryTypes.SELECT });
  return row ? Object.values(row)[0] : null;
};

const columnExists = (table, column) => scalar(
  `SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND LOWER(TABLE_NAME) = ? AND COLUMN_NAME = ?`,
  [table, column]
).then(Boolean);

const indexExists = (table, indexName) => scalar(
  `SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND LOWER(TABLE_NAME) = ? AND INDEX_NAME = ?`,
  [table, indexName]
).then(Boolean);

const foreignKeyExists = (table, name) => scalar(
  `SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = DATABASE() AND LOWER(TABLE_NAME) = ? AND CONSTRAINT_NAME = ? AND CONSTRAINT_TYPE = 'FOREIGN KEY'`,
  [table, name]
).then(Boolean);

const addColumnIfMissing = async (table, column, definition) => {
  if (!(await columnExists(table, column))) {
    await sequelize.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
    console.log(`Added ${table}.${column}`);
  }
};

const addUniqueIfMissing = async (table, indexName, columns) => {
  if (!(await indexExists(table, indexName))) {
    await sequelize.query(`ALTER TABLE \`${table}\` ADD UNIQUE INDEX \`${indexName}\` (${columns})`);
    console.log(`Added unique index ${table}.${indexName}`);
  }
};

// Creates the tables that do not exist yet, using the CREATE statements from the schema file (seed data is skipped)
const createMissingTables = async () => {
  const sql = fs.readFileSync(SCHEMA_FILE, 'utf8')
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n');
  const statements = sql.split(';').map((s) => s.trim()).filter((s) => /^CREATE TABLE IF NOT EXISTS/i.test(s));
  for (const statement of statements) {
    await sequelize.query(statement);
  }
};

const migrate = async () => {
  await sequelize.authenticate();

  // 1. Reviews belonged to the removed patient features
  await sequelize.query('DROP TABLE IF EXISTS reviews');
  console.log('Dropped reviews (if present)');

  // 2. Doctor profile columns
  await addColumnIfMissing('doctors', 'degrees', 'VARCHAR(255) NULL');
  await addColumnIfMissing('doctors', 'bio', 'TEXT NULL');
  await addColumnIfMissing('doctors', 'photo_name', 'VARCHAR(80) NULL');

  // Patient email is optional on the public booking form
  await sequelize.query('ALTER TABLE patients MODIFY email VARCHAR(150) NULL');

  // 3. Duplicate doctor emails must be fixed by hand; the unique key cannot be added until they are
  if (!(await indexExists('doctors', 'doctors_email_unique'))) {
    const duplicates = await sequelize.query(
      'SELECT email, COUNT(*) AS total FROM doctors GROUP BY email HAVING COUNT(*) > 1',
      { type: QueryTypes.SELECT }
    );
    if (duplicates.length) {
      throw new Error(`Duplicate doctor emails must be fixed first: ${duplicates.map((d) => d.email).join(', ')}`);
    }
    await addUniqueIfMissing('doctors', 'doctors_email_unique', '`email`');
  }

  // 4. Specialties: merge duplicate names, then enforce uniqueness
  const dupSpecialties = await sequelize.query(
    'SELECT name, MIN(id) AS keep_id FROM specialties GROUP BY name HAVING COUNT(*) > 1',
    { type: QueryTypes.SELECT }
  );
  for (const { name, keep_id } of dupSpecialties) {
    const others = await sequelize.query('SELECT id FROM specialties WHERE name = ? AND id <> ?', {
      replacements: [name, keep_id],
      type: QueryTypes.SELECT,
    });
    for (const { id } of others) {
      await sequelize.query('UPDATE IGNORE doctor_specialties SET specialty_id = ? WHERE specialty_id = ?', { replacements: [keep_id, id] });
      await sequelize.query('DELETE FROM doctor_specialties WHERE specialty_id = ?', { replacements: [id] });
      await sequelize.query('DELETE FROM specialties WHERE id = ?', { replacements: [id] });
    }
    console.log(`Merged duplicate specialty "${name}" into id ${keep_id}`);
  }
  await addUniqueIfMissing('specialties', 'specialties_name_unique', '`name`');

  // 5. Doctor-specialty links: remove repeated pairs, then enforce uniqueness
  await sequelize.query(`DELETE d1 FROM doctor_specialties d1
    JOIN doctor_specialties d2 ON d1.doctor_id = d2.doctor_id AND d1.specialty_id = d2.specialty_id AND d1.id > d2.id`);
  await addUniqueIfMissing('doctor_specialties', 'doctor_specialties_pair_unique', '`doctor_id`, `specialty_id`');

  // 6. Appointments: one status enum with 'pending' as the default, and no cascading deletes of bookings
  await sequelize.query("UPDATE appointments SET status = 'pending' WHERE status IS NULL");
  await sequelize.query(`ALTER TABLE appointments MODIFY status ENUM('pending','scheduled','canceled','completed') NOT NULL DEFAULT 'pending'`);
  const cascadeKeys = await sequelize.query(
    `SELECT CONSTRAINT_NAME AS name FROM information_schema.REFERENTIAL_CONSTRAINTS
     WHERE CONSTRAINT_SCHEMA = DATABASE() AND LOWER(TABLE_NAME) = 'appointments' AND DELETE_RULE = 'CASCADE'`,
    { type: QueryTypes.SELECT }
  );
  for (const { name } of cascadeKeys) {
    await sequelize.query(`ALTER TABLE appointments DROP FOREIGN KEY \`${name}\``);
  }
  if (cascadeKeys.length) console.log(`Removed ${cascadeKeys.length} cascading appointment foreign keys`);
  const bookingKeys = [
    ['appointments_patient_fk', 'patient_id', 'patients'],
    ['appointments_doctor_fk', 'doctor_id', 'doctors'],
  ];
  for (const [name, column, referenced] of bookingKeys) {
    if (!(await foreignKeyExists('appointments', name))) {
      await sequelize.query(`ALTER TABLE appointments ADD CONSTRAINT \`${name}\` FOREIGN KEY (\`${column}\`) REFERENCES \`${referenced}\` (id) ON DELETE RESTRICT ON UPDATE CASCADE`);
      console.log(`Added ${name}`);
    }
  }

  // 7. Tables that exist in the models but were missing from the database (and hospital_photos)
  await createMissingTables();

  // 8. One character set everywhere
  for (const table of TABLES) {
    await sequelize.query(`ALTER TABLE \`${table}\` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  }

  console.log('Hospital migration complete');
};

migrate()
  .catch((error) => {
    console.error('Migration failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
