// One-time migration: adds surgery_types (the surgery catalog) and marks appointments as consultation or surgery.
// Missing catalog entries are added; existing ones are left alone. Safe to run more than once.
// Usage: node db/migrate-surgery.js
require('dotenv').config();
const { Sequelize, QueryTypes } = require('sequelize');
const catalog = require('./surgeryCatalog');

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  { host: process.env.DB_HOST, port: process.env.DB_PORT, dialect: 'mysql', logging: false }
);

const columnExists = async (table, column) => {
  const rows = await sequelize.query(
    `SELECT 1 FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND LOWER(TABLE_NAME) = :table AND COLUMN_NAME = :column`,
    { replacements: { table, column }, type: QueryTypes.SELECT }
  );
  return rows.length > 0;
};

const migrate = async () => {
  await sequelize.authenticate();

  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS surgery_types (
      id INT NOT NULL AUTO_INCREMENT,
      specialty_id INT NOT NULL,
      slug VARCHAR(80) NOT NULL,
      icon VARCHAR(16) NULL,
      name_en VARCHAR(150) NOT NULL,
      name_ar VARCHAR(150) NOT NULL,
      summary_en TEXT NOT NULL,
      summary_ar TEXT NOT NULL,
      anesthesia_en VARCHAR(120) NOT NULL,
      anesthesia_ar VARCHAR(120) NOT NULL,
      preparation_en TEXT NOT NULL,
      preparation_ar TEXT NOT NULL,
      recovery_en TEXT NOT NULL,
      recovery_ar TEXT NOT NULL,
      duration_minutes INT NOT NULL,
      hospital_stay_days INT NOT NULL DEFAULT 0,
      PRIMARY KEY (id),
      UNIQUE KEY surgery_types_slug_unique (slug),
      KEY surgery_types_specialty_idx (specialty_id),
      CONSTRAINT surgery_types_specialty_fk FOREIGN KEY (specialty_id) REFERENCES specialties (id) ON DELETE RESTRICT ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  if (!(await columnExists('appointments', 'type'))) {
    await sequelize.query(`ALTER TABLE appointments ADD COLUMN type ENUM('consultation','surgery') NOT NULL DEFAULT 'consultation'`);
    console.log('Added appointments.type');
  }
  if (!(await columnExists('appointments', 'surgery_type_id'))) {
    await sequelize.query(`
      ALTER TABLE appointments
        ADD COLUMN surgery_type_id INT NULL,
        ADD KEY appointments_surgery_idx (surgery_type_id),
        ADD CONSTRAINT appointments_surgery_fk FOREIGN KEY (surgery_type_id) REFERENCES surgery_types (id) ON DELETE RESTRICT ON UPDATE CASCADE
    `);
    console.log('Added appointments.surgery_type_id');
  }

  let added = 0;
  for (const item of catalog) {
    const [specialty] = await sequelize.query('SELECT id FROM specialties WHERE name = :name', {
      replacements: { name: item.specialty }, type: QueryTypes.SELECT,
    });
    if (!specialty) {
      console.warn(`Skipped ${item.slug}: specialty "${item.specialty}" does not exist`);
      continue;
    }
    const { specialty: ignored, ...values } = item;
    const [, meta] = await sequelize.query(
      `INSERT IGNORE INTO surgery_types
        (specialty_id, slug, icon, name_en, name_ar, summary_en, summary_ar, anesthesia_en, anesthesia_ar,
         preparation_en, preparation_ar, recovery_en, recovery_ar, duration_minutes, hospital_stay_days)
       VALUES (:specialty_id, :slug, :icon, :name_en, :name_ar, :summary_en, :summary_ar, :anesthesia_en, :anesthesia_ar,
         :preparation_en, :preparation_ar, :recovery_en, :recovery_ar, :duration_minutes, :hospital_stay_days)`,
      { replacements: { ...values, specialty_id: specialty.id } }
    );
    added += typeof meta === 'number' ? meta : (meta?.affectedRows ?? 0);
  }
  console.log(`Added ${added} surgery types`);
  console.log('Surgery migration complete');
};

migrate()
  .catch((error) => {
    console.error('Migration failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
