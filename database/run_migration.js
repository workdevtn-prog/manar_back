// Migration script to add vehicle_matricule to umrah_activities
require('dotenv').config();
const mysql = require('mysql2/promise');

async function runMigration() {
  const useLocalDb = (process.env.USE_LOCAL_DB || '').toLowerCase() === 'true' || process.env.NODE_ENV !== 'production';
  
  const config = useLocalDb ? {
    host: process.env.DB_LOCAL_HOST || 'localhost',
    user: process.env.DB_LOCAL_USER || 'root',
    password: process.env.DB_LOCAL_PASSWORD || '',
    database: process.env.DB_LOCAL_NAME || 'manarv2',
    port: parseInt(process.env.DB_LOCAL_PORT || '3306')
  } : {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: parseInt(process.env.DB_PORT || '3306')
  };

  console.log(`\n🔄 Running migration on ${useLocalDb ? 'LOCAL' : 'SERVER'} database: ${config.database}`);
  
  try {
    const connection = await mysql.createConnection(config);
    
    // Check if column already exists
    const [columns] = await connection.query(
      "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'umrah_activities' AND COLUMN_NAME = 'vehicle_matricule'",
      [config.database]
    );
    
    if (columns.length > 0) {
      console.log('✅ vehicle_matricule column already exists in umrah_activities table');
    } else {
      // Add vehicle_matricule column
      await connection.query(`
        ALTER TABLE umrah_activities 
        ADD COLUMN vehicle_matricule VARCHAR(50) DEFAULT NULL 
        AFTER driver_phone
      `);
      
      console.log('✅ Successfully added vehicle_matricule column to umrah_activities table');
    }
    
    await connection.end();
    console.log('✅ Migration completed successfully\n');
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  }
}

runMigration();
