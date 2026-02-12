const db = require('../config/database');

/**
 * Automatically update activity statuses based on current time
 * ONLY updates: pending → in_progress (when time arrives)
 * Does NOT override manually set statuses (completed, cancelled, etc.)
 */
const updateActivityStatuses = async () => {
  const connection = await db.getConnection();
  
  try {
    const now = new Date();
    const currentDate = now.toISOString().split('T')[0];
    const currentTime = now.toTimeString().split(' ')[0].substring(0, 5);

    await connection.beginTransaction();

    // Update flights to in_progress when ETD time arrives (within 2 hours)
    // ONLY if status is 'pending' - don't override manually set statuses
    await connection.query(`
  	UPDATE flights
  	SET status = 'in_progress'
  	WHERE status = 'pending'
  	AND flight_date = CURDATE()
  	AND TIMESTAMP(flight_date, etd) <= DATE_ADD(NOW(), INTERVAL 2 HOUR)
    `);

    // Update transportation to in_progress when transport time arrives (within 1 hour)
    // ONLY if status is 'pending' - don't override manually set statuses
    await connection.query(`
        UPDATE transportation
  	SET status = 'in_progress'
  	WHERE status = 'pending'
  	AND transport_date = CURDATE()
  	AND TIMESTAMP(transport_date) <= DATE_ADD(NOW(), INTERVAL 2 HOUR)
    `);

    // Update umrah activities to in_progress when activity date arrives
    // ONLY if status is 'pending' - don't override manually set statuses
    await connection.query(`
      UPDATE umrah_activities 
      SET status = 'in_progress' 
      WHERE status = 'pending' 
      AND activity_date = ?
    `, [currentDate]);

    // Update hotels check-in to in_progress on check-in date
    // ONLY if status is 'pending' - don't override manually set statuses
    await connection.query(`
      UPDATE hotels 
      SET checkin_status = 'in_progress' 
      WHERE checkin_status = 'pending' 
      AND check_in = ?
    `, [currentDate]);

    // NOTE: We do NOT automatically mark things as 'completed'
    // This must be done manually by the Amaliyat team
    // This prevents overriding manual status changes

    await connection.commit();

    const result = {
      success: true,
      message: 'Activity statuses updated successfully (pending → in_progress only)',
      timestamp: now
    };

    console.log('Auto-status update completed:', result);
    return result;

  } catch (error) {
    await connection.rollback();
    console.error('Error updating activity statuses:', error);
    throw error;
  } finally {
    connection.release();
  }
};

module.exports = { updateActivityStatuses };
