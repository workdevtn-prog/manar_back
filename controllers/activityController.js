const db = require('../config/database');

// @desc    Get activity logs with filtering
// @route   GET /api/activities
// @access  Private (Admin)
exports.getActivities = async (req, res, next) => {
  try {
    const { 
      user_id, 
      agency_id, 
      action_type, 
      entity_type, 
      start_date, 
      end_date,
      limit = 100,
      offset = 0
    } = req.query;

    let query = `
      SELECT 
        al.*,
        u.username, u.full_name, u.role,
        a.agency_name, a.agency_code
      FROM user_activity_logs al
      LEFT JOIN users u ON al.user_id = u.id
      LEFT JOIN agencies a ON al.agency_id = a.id
      WHERE 1=1
    `;
    const params = [];

    if (user_id) {
      query += ' AND al.user_id = ?';
      params.push(user_id);
    }

    if (agency_id) {
      query += ' AND al.agency_id = ?';
      params.push(agency_id);
    }

    if (action_type) {
      query += ' AND al.action_type = ?';
      params.push(action_type);
    }

    if (entity_type) {
      query += ' AND al.entity_type = ?';
      params.push(entity_type);
    }

    if (start_date) {
      query += ' AND al.created_at >= ?';
      params.push(start_date);
    }

    if (end_date) {
      query += ' AND al.created_at <= ?';
      params.push(end_date);
    }

    query += ' ORDER BY al.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [activities] = await db.query(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM user_activity_logs WHERE 1=1';
    const countParams = [];

    if (user_id) {
      countQuery += ' AND user_id = ?';
      countParams.push(user_id);
    }
    if (agency_id) {
      countQuery += ' AND agency_id = ?';
      countParams.push(agency_id);
    }
    if (action_type) {
      countQuery += ' AND action_type = ?';
      countParams.push(action_type);
    }
    if (entity_type) {
      countQuery += ' AND entity_type = ?';
      countParams.push(entity_type);
    }
    if (start_date) {
      countQuery += ' AND created_at >= ?';
      countParams.push(start_date);
    }
    if (end_date) {
      countQuery += ' AND created_at <= ?';
      countParams.push(end_date);
    }

    const [countResult] = await db.query(countQuery, countParams);

    res.json({
      success: true,
      count: activities.length,
      total: countResult[0].total,
      data: activities
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get activity statistics
// @route   GET /api/activities/stats
// @access  Private (Admin)
exports.getActivityStats = async (req, res, next) => {
  try {
    const { start_date, end_date, agency_id } = req.query;

    let dateFilter = '';
    const params = [];

    if (start_date && end_date) {
      dateFilter = ' AND created_at BETWEEN ? AND ?';
      params.push(start_date, end_date);
    }

    let agencyFilter = '';
    if (agency_id) {
      agencyFilter = ' AND agency_id = ?';
      params.push(agency_id);
    }

    // Total activities by action type
    const [actionStats] = await db.query(`
      SELECT action_type, COUNT(*) as count
      FROM user_activity_logs
      WHERE 1=1 ${dateFilter} ${agencyFilter}
      GROUP BY action_type
    `, params);

    // Total activities by entity type
    const [entityStats] = await db.query(`
      SELECT entity_type, COUNT(*) as count
      FROM user_activity_logs
      WHERE 1=1 ${dateFilter} ${agencyFilter}
      GROUP BY entity_type
    `, params);

    // Most active users
    const [userStats] = await db.query(`
      SELECT 
        al.user_id,
        u.username,
        u.full_name,
        u.role,
        COUNT(*) as activity_count
      FROM user_activity_logs al
      LEFT JOIN users u ON al.user_id = u.id
      WHERE 1=1 ${dateFilter} ${agencyFilter}
      GROUP BY al.user_id
      ORDER BY activity_count DESC
      LIMIT 10
    `, params);

    // Daily activity trend (last 30 days)
    const [dailyStats] = await db.query(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as count
      FROM user_activity_logs
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) ${agencyFilter}
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `, agency_id ? [agency_id] : []);

    res.json({
      success: true,
      data: {
        by_action: actionStats,
        by_entity: entityStats,
        top_users: userStats,
        daily_trend: dailyStats
      }
    });
  } catch (error) {
    next(error);
  }
};

// Log activity helper function
exports.logActivity = async (userId, agencyId, actionType, entityType, entityId, description, oldValue = null, newValue = null, ipAddress = null) => {
  try {
    await db.query(
      `INSERT INTO user_activity_logs (user_id, agency_id, action_type, entity_type, entity_id, description, old_value, new_value, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, agencyId, actionType, entityType, entityId, description, oldValue, newValue, ipAddress]
    );
  } catch (error) {
    console.error('Error logging activity:', error);
  }
};

module.exports = exports;
