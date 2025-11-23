const mysql = require('mysql2/promise');

const {
  MYSQL_HOST = 'localhost',
  MYSQL_USER = 'root',
  MYSQL_PASSWORD = '',
  MYSQL_PORT = 3306,
  DB_NAME = 'campus_events'
} = process.env;

async function main() {
  console.log('Connecting to MySQL server...');
  const conn = await mysql.createConnection({
    host: MYSQL_HOST,
    user: MYSQL_USER,
    password: MYSQL_PASSWORD,
    port: Number(MYSQL_PORT)
  });

  console.log('Connected. Ensuring database:', DB_NAME);
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\``);
  await conn.changeUser({ database: DB_NAME });

  const createUsers = `CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    student_id VARCHAR(50) NOT NULL,
    category VARCHAR(50) NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'student'
  )`;

  const createEvents = `CREATE TABLE IF NOT EXISTS events (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    date DATE NOT NULL,
    time VARCHAR(20) NOT NULL,
    venue VARCHAR(255) NOT NULL,
    description TEXT
  )`;

  const createRegistrations = `CREATE TABLE IF NOT EXISTS registrations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    event_id INT NOT NULL,
    student_name VARCHAR(100) NOT NULL,
    student_email VARCHAR(100) NOT NULL,
    registered_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
  )`;

  console.log('Creating tables (if not exists)...');
  await conn.query(createUsers);
  await conn.query(createEvents);
  await conn.query(createRegistrations);

  console.log('All done. Closing connection.');
  await conn.end();
}

main().catch(err => {
  console.error('Failed to create database/tables:', err.message || err);
  process.exit(1);
});
