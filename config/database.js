const mysql = require('mysql2');
const dotenv = require('dotenv');

dotenv.config();

// Decide whether to use local DB configuration
const useLocalDb = (process.env.USE_LOCAL_DB || '').toLowerCase() === 'true' || process.env.NODE_ENV !== 'production';

const dbConfig = useLocalDb
  ? {
      host: process.env.DB_LOCAL_HOST || 'localhost',
      user: process.env.DB_LOCAL_USER || 'root',
      password: process.env.DB_LOCAL_PASSWORD || '',
      database: process.env.DB_LOCAL_NAME || 'manarv2',
      port: Number(process.env.DB_LOCAL_PORT || 3306)
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'manarv2',
      port: Number(process.env.DB_PORT || 3306)
    };

// Create connection pool
const pool = mysql.createPool({
  ...dbConfig,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Get promise-based connection
const promisePool = pool.promise();

// Test connection
pool.getConnection((err, connection) => {
  if (err) {
    console.error('❌ Database connection failed:', err.message);
    return;
  }
  console.log(`✅ Database connected successfully (${useLocalDb ? 'LOCAL' : 'SERVER'})`);
  connection.release();
});

module.exports = promisePool;
