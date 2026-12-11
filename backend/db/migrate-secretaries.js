require('dotenv').config();
const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    dialect: 'mysql',
    logging: false,
  }
);

const migrate = async () => {
  await sequelize.authenticate();
  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS secretaries (
      id INT NOT NULL AUTO_INCREMENT,
      first_name VARCHAR(200) NOT NULL,
      last_name VARCHAR(200) NOT NULL,
      username VARCHAR(40) NOT NULL,
      password VARCHAR(200) NOT NULL,
      PRIMARY KEY (id),
      UNIQUE KEY secretaries_username_unique (username)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  console.log('Secretary accounts table is ready');
};

migrate()
  .catch((error) => {
    console.error('Secretary migration failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
