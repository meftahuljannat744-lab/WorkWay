
require("dotenv").config();

const mysql = require("mysql2/promise");

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  // Hosted databases usually require TLS.
  ...(process.env.DB_SSL === "true" ? { ssl: { minVersion: "TLSv1.2" } } : {}),

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,

  // Keep SQL DATE values as strings to prevent timezone shifts.
  dateStrings: true
});

module.exports = pool;
