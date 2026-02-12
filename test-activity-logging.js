const db = require('./config/database');
const { logActivityManual } = require('./middleware/activityLogger');

(async () => {
  try {
    console.log('🧪 Testing activity logging...');
    
    // Create test log
    await logActivityManual(
      1,           // user_id
      null,        // agency_id
      'LOGIN',     // action_type
      'USER',      // entity_type
      1,           // entity_id
      'Test login activity for verification',
      null,        // old_value
      null,        // new_value
      '127.0.0.1'  // ip_address
    );
    
    console.log('✅ Test activity logged successfully');
    
    // Fetch recent logs
    const [rows] = await db.query('SELECT * FROM user_activity_logs ORDER BY created_at DESC LIMIT 3');
    console.log('\n Recent activities:');
    rows.forEach((row, index) => {
      console.log(`\n${index + 1}. ${row.action_type} - ${row.entity_type}`);
      console.log(`   User ID: ${row.user_id}`);
      console.log(`   Description: ${row.description}`);
      console.log(`   Time: ${row.created_at}`);
    });
    
    console.log('\n✅ Activity tracking is working!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
})();
