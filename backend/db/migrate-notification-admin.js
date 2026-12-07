// One-time migration: notification_logs.sent_by_id may be empty (admin WhatsApp links have no user id).
// Safe to run more than once. Usage: node db/migrate-notification-admin.js
require('dotenv').config();
const { Sequelize, QueryTypes } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  { host: process.env.DB_HOST, port: process.env.DB_PORT, dialect: 'mysql', logging: false }
);

const migrate = async () => {
  await sequelize.authenticate();

  const [column] = await sequelize.query(
    `SELECT COLUMN_TYPE, IS_NULLABLE FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND LOWER(TABLE_NAME) = 'notification_logs' AND COLUMN_NAME = 'sent_by_id'`,
    { type: QueryTypes.SELECT }
  );
  if (column && column.IS_NULLABLE === 'NO') {
    await sequelize.query(`ALTER TABLE notification_logs MODIFY sent_by_id ${column.COLUMN_TYPE} NULL`);
    console.log('Made notification_logs.sent_by_id nullable');
  }

  console.log('Notification migration complete');
};

migrate()
  .catch((error) => {
    console.error('Migration failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
