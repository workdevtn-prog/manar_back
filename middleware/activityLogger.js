const db = require('../config/database');

/**
 * Middleware to automatically log user activities
 */
const activityLogger = (actionType, entityType, descriptionGenerator) => {
  return async (req, res, next) => {
    // Store original json method
    const originalJson = res.json.bind(res);

    // Override res.json to capture response
    res.json = function(data) {
      // Only log on successful operations (2xx status codes)
      if (res.statusCode >= 200 && res.statusCode < 300) {
        // Log activity asynchronously (don't wait)
        logActivity(req, actionType, entityType, descriptionGenerator, data).catch(err => {
          console.error('Activity logging error:', err);
        });
      }
      
      // Call original json method
      return originalJson(data);
    };

    next();
  };
};

/**
 * Helper function to log activity
 */
const logActivity = async (req, actionType, entityType, descriptionGenerator, responseData) => {
  try {
    const userId = req.user?.id;
    const agencyId = req.user?.agency_id || null;
    const ipAddress = req.ip || req.connection.remoteAddress;
    
    // Generate description
    const description = typeof descriptionGenerator === 'function' 
      ? descriptionGenerator(req, responseData) 
      : descriptionGenerator;

    // Extract entity ID from request or response
    let entityId = req.params.id || req.params.groupId || req.body.id || null;
    if (!entityId && responseData?.data?.id) {
      entityId = responseData.data.id;
    }
    if (!entityId && responseData?.data?.insertId) {
      entityId = responseData.data.insertId;
    }

    // Get old and new values for updates
    let oldValue = null;
    let newValue = null;
    
    if (actionType === 'UPDATE') {
      oldValue = req.oldData ? JSON.stringify(req.oldData) : null;
      newValue = req.body ? JSON.stringify(req.body) : null;
    }

    await db.query(
      `INSERT INTO user_activity_logs 
       (user_id, agency_id, action_type, entity_type, entity_id, description, old_value, new_value, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, agencyId, actionType, entityType, entityId, description, oldValue, newValue, ipAddress]
    );
  } catch (error) {
    console.error('Failed to log activity:', error);
  }
};

/**
 * Manual activity logging function
 */
const logActivityManual = async (userId, agencyId, actionType, entityType, entityId, description, oldValue = null, newValue = null, ipAddress = null) => {
  try {
    await db.query(
      `INSERT INTO user_activity_logs 
       (user_id, agency_id, action_type, entity_type, entity_id, description, old_value, new_value, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, agencyId, actionType, entityType, entityId, description, oldValue, newValue, ipAddress]
    );
  } catch (error) {
    console.error('Failed to log activity manually:', error);
  }
};

module.exports = {
  activityLogger,
  logActivityManual
};
