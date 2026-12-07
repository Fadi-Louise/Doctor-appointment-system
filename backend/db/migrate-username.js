// One-time migration: sign-in usernames for doctors.
// Adds doctors.username, fills it for existing doctors from their slug (dr-john-doe -> john.doe), and makes it unique.
// Safe to run more than once. Usage: node db/migrate-username.js
require('dotenv').config();
const { Sequelize, QueryTypes } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  { host: process.env.DB_HOST, port: process.env.DB_PORT, dialect: 'mysql', logging: false, charset: 'utf8mb4' }
);

const select = (sql, replacements) => sequelize.query(sql, { replacements, type: QueryTypes.SELECT });

const migrate = async () => {
  await sequelize.authenticate();

  const column = await select(
    `SELECT 1 FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND LOWER(TABLE_NAME) = 'doctors' AND COLUMN_NAME = 'username'`
  );
  if (column.length === 0) {
    await sequelize.query('ALTER TABLE doctors ADD COLUMN username VARCHAR(40) NULL');
    console.log('Added doctors.username');
  }

  const doctors = await select('SELECT id, slug, first_name, last_name FROM doctors WHERE username IS NULL OR username = \'\' ORDER BY id');
  const taken = new Set((await select('SELECT username FROM doctors WHERE username IS NOT NULL AND username <> \'\'')).map((row) => row.username.toLowerCase()));
  for (const doctor of doctors) {
    const source = doctor.slug ? doctor.slug.replace(/^dr-/, '') : `${doctor.first_name}-${doctor.last_name}`;
    const base = source.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '') || `doctor${doctor.id}`;
    let username = base.length >= 3 ? base.slice(0, 36) : `${base}.${doctor.id}`;
    for (let n = 2; taken.has(username); n += 1) username = `${base.slice(0, 33)}.${n}`;
    taken.add(username);
    await sequelize.query('UPDATE doctors SET username = :username WHERE id = :id', { replacements: { username, id: doctor.id } });
    console.log(`Doctor ${doctor.id} username: ${username}`);
  }

  const index = await select(
    `SELECT 1 FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE() AND LOWER(TABLE_NAME) = 'doctors' AND INDEX_NAME = 'doctors_username_unique'`
  );
  if (index.length === 0) {
    await sequelize.query('ALTER TABLE doctors ADD UNIQUE KEY doctors_username_unique (username)');
    console.log('Added unique key doctors_username_unique');
  }

  console.log('Username migration complete');
};

migrate()
  .catch((error) => {
    console.error('Migration failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
