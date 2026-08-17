const mysql = require('mysql2/promise');
require('dotenv').config();

// Create MySQL connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'careercompass',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Helper function to test database connectivity
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('✅ Successfully connected to MySQL database.');
    connection.release();
    return true;
  } catch (error) {
    console.warn('⚠️ MySQL connection warning:', error.message);
    return false;
  }
}

module.exports = {
  pool,
  testConnection
};
