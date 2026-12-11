// Idempotently adds the hospital departments supplied for the public specialty directory.
// Usage: node db/migrate-specialties.js
require('dotenv').config();
const { Sequelize, QueryTypes } = require('sequelize');
const catalog = require('./specialtyCatalog');

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  { host: process.env.DB_HOST, port: process.env.DB_PORT, dialect: 'mysql', logging: false }
);

const migrate = async () => {
  await sequelize.authenticate();
  let added = 0;

  for (const specialty of catalog) {
    const [existing] = await sequelize.query(
      'SELECT id, name_ar FROM specialties WHERE name = :name LIMIT 1',
      { replacements: { name: specialty.name }, type: QueryTypes.SELECT }
    );

    if (!existing) {
      const [, result] = await sequelize.query(
        'INSERT IGNORE INTO specialties (name, name_ar) VALUES (:name, :name_ar)',
        { replacements: specialty }
      );
      added += typeof result === 'number' ? result : (result?.affectedRows ?? 0);
    } else if (!existing.name_ar) {
      await sequelize.query(
        'UPDATE specialties SET name_ar = :name_ar WHERE id = :id AND name_ar IS NULL',
        { replacements: { id: existing.id, name_ar: specialty.name_ar } }
      );
    }
  }

  console.log(`Added ${added} hospital specialties`);
};

migrate()
  .catch((error) => {
    console.error('Specialty migration failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
