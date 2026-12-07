// One-time migration for Phase 7 (public guest booking).
// Adds doctors.slug (backfilled), and makes patients.password and patients.address_id nullable.
// Safe to run more than once. Usage: node db/migrate-guest-booking.js
require('dotenv').config();
const { Sequelize, QueryTypes } = require('sequelize');
const { uniqueSlug, doctorSlugBase } = require('../utils/slug');

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  { host: process.env.DB_HOST, port: process.env.DB_PORT, dialect: 'mysql', logging: false }
);

const columnInfo = async (table, column) => {
  const [row] = await sequelize.query(
    `SELECT COLUMN_TYPE, IS_NULLABLE FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND LOWER(TABLE_NAME) = ? AND COLUMN_NAME = ?`,
    { replacements: [table, column], type: QueryTypes.SELECT }
  );
  return row || null;
};

const indexExists = async (table, indexName) => {
  const rows = await sequelize.query(
    `SELECT 1 FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE() AND LOWER(TABLE_NAME) = ? AND INDEX_NAME = ? LIMIT 1`,
    { replacements: [table, indexName], type: QueryTypes.SELECT }
  );
  return rows.length > 0;
};

const migrate = async () => {
  await sequelize.authenticate();

  // 1. doctors.slug column, unique index, and backfill
  if (!(await columnInfo('doctors', 'slug'))) {
    await sequelize.query('ALTER TABLE doctors ADD COLUMN slug VARCHAR(120) NULL');
    console.log('Added doctors.slug');
  }
  const doctorsWithoutSlug = await sequelize.query(
    'SELECT id, first_name, last_name FROM doctors WHERE slug IS NULL ORDER BY id',
    { type: QueryTypes.SELECT }
  );
  for (const doctor of doctorsWithoutSlug) {
    const slug = await uniqueSlug(doctorSlugBase(doctor.first_name, doctor.last_name), async (candidate) => {
      const rows = await sequelize.query('SELECT 1 FROM doctors WHERE slug = ? LIMIT 1', {
        replacements: [candidate],
        type: QueryTypes.SELECT,
      });
      return rows.length > 0;
    });
    await sequelize.query('UPDATE doctors SET slug = ? WHERE id = ?', { replacements: [slug, doctor.id] });
    console.log(`Doctor ${doctor.id} -> ${slug}`);
  }
  if (!(await indexExists('doctors', 'slug'))) {
    await sequelize.query('ALTER TABLE doctors ADD UNIQUE INDEX slug (slug)');
    console.log('Added unique index on doctors.slug');
  }

  // 2. patients: allow guest records without a password or address
  const password = await columnInfo('patients', 'password');
  if (password && password.IS_NULLABLE === 'NO') {
    await sequelize.query(`ALTER TABLE patients MODIFY password ${password.COLUMN_TYPE} NULL`);
    console.log('Made patients.password nullable');
  }
  const addressId = await columnInfo('patients', 'address_id');
  if (addressId && addressId.IS_NULLABLE === 'NO') {
    await sequelize.query(`ALTER TABLE patients MODIFY address_id ${addressId.COLUMN_TYPE} NULL`);
    console.log('Made patients.address_id nullable');
  }

  console.log('Guest booking migration complete');
};

migrate()
  .catch((error) => {
    console.error('Migration failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
