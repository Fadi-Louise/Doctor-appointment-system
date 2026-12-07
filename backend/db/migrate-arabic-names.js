// One-time migration: optional Arabic names for doctors and specialties, so the site can show them in Arabic.
// Adds the columns when missing and fills the seeded rows only where the Arabic value is still empty.
// Safe to run more than once. Usage: node db/migrate-arabic-names.js
require('dotenv').config();
const { Sequelize, QueryTypes } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  { host: process.env.DB_HOST, port: process.env.DB_PORT, dialect: 'mysql', logging: false, charset: 'utf8mb4' }
);

const COLUMNS = [
  ['specialties', 'name_ar', 'VARCHAR(255) NULL'],
  ['doctors', 'first_name_ar', 'VARCHAR(200) NULL'],
  ['doctors', 'last_name_ar', 'VARCHAR(200) NULL'],
  ['doctors', 'degrees_ar', 'VARCHAR(255) NULL'],
  ['doctors', 'bio_ar', 'TEXT NULL'],
];

const SPECIALTIES = {
  Cardiology: 'أمراض القلب',
  Dermatology: 'الأمراض الجلدية',
  Orthopedics: 'جراحة العظام',
};

const DOCTORS = {
  'dr-john-doe': {
    first_name_ar: 'جون',
    last_name_ar: 'دو',
    degrees_ar: 'دكتوراه في الطب، زميل الكلية الأمريكية لأمراض القلب',
    bio_ar: 'استشاري أمراض القلب بخبرة 20 عامًا.',
  },
  'dr-alice-smith': {
    first_name_ar: 'أليس',
    last_name_ar: 'سميث',
    degrees_ar: 'دكتوراه في الطب، ماجستير في الأمراض الجلدية',
    bio_ar: 'أخصائية في الأمراض الجلدية والتجميل الجلدي.',
  },
};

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

  for (const [table, column, definition] of COLUMNS) {
    if (!(await columnExists(table, column))) {
      await sequelize.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
      console.log(`Added ${table}.${column}`);
    }
  }

  for (const [name, name_ar] of Object.entries(SPECIALTIES)) {
    await sequelize.query(
      'UPDATE specialties SET name_ar = :name_ar WHERE name = :name AND (name_ar IS NULL OR name_ar = \'\')',
      { replacements: { name, name_ar } }
    );
  }

  for (const [slug, values] of Object.entries(DOCTORS)) {
    for (const [column, value] of Object.entries(values)) {
      await sequelize.query(
        `UPDATE doctors SET ${column} = :value WHERE slug = :slug AND (${column} IS NULL OR ${column} = '')`,
        { replacements: { slug, value } }
      );
    }
  }

  console.log('Arabic names migration complete');
};

migrate()
  .catch((error) => {
    console.error('Migration failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
