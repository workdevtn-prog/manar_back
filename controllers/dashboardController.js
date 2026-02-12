const db = require('../config/database');

// @desc    Get dashboard statistics based on role
// @route   GET /api/dashboard/stats
// @access  Private
exports.getDashboardStats = async (req, res, next) => {
  try {
    const { role, id } = req.user;

    let stats = {};

    if (role === 'admin') {
      // Admin sees everything
      const [totalGroups] = await db.query('SELECT COUNT(*) as count FROM groups');
      
      // Count completed operations - same logic as Operations Dashboard
      const [allOperations] = await db.query(`
        SELECT g.id,
        (SELECT COUNT(*) FROM flights WHERE group_id = g.id) +
        (SELECT COUNT(*) FROM hotels WHERE group_id = g.id) +
        (SELECT COUNT(*) FROM transportation WHERE group_id = g.id) +
        (SELECT COUNT(*) FROM umrah_activities WHERE group_id = g.id) as total_activities,
        (SELECT COUNT(*) FROM flights WHERE group_id = g.id AND flight_date >= CURDATE()) +
        (SELECT COUNT(*) FROM hotels WHERE group_id = g.id AND check_in >= CURDATE()) +
        (SELECT COUNT(*) FROM transportation WHERE group_id = g.id AND transport_date >= CURDATE()) +
        (SELECT COUNT(*) FROM umrah_activities WHERE group_id = g.id AND activity_date >= CURDATE()) as future_activities
        FROM groups g
        WHERE g.status IN ("approved", "in_operation", "completed")
      `);
      
      // Filter completed: has activities AND all in the past
      let totalOperations = 0;
      allOperations.forEach(op => {
        if (op.total_activities > 0 && op.future_activities === 0) {
          totalOperations++;
        }
      });
      
      const [totalPilgrims] = await db.query('SELECT SUM(total_passengers) as count FROM groups');
      const [activeGroups] = await db.query('SELECT COUNT(*) as count FROM groups WHERE status IN ("draft", "pending_check", "checked", "approved", "in_operation")');
      
      const [statusBreakdown] = await db.query(`
        SELECT status, COUNT(*) as count 
        FROM groups 
        GROUP BY status
      `);

      const [incompleteOperations] = await db.query(`
        SELECT COUNT(*) as count 
        FROM groups 
        WHERE status NOT IN ("completed", "rejected")
      `);

      const [todaysOperations] = await db.query(`
        SELECT COUNT(*) as count 
        FROM groups 
        WHERE DATE(created_at) = CURDATE()
      `);

      const [upcomingFlights] = await db.query(`
        SELECT COUNT(*) as count 
        FROM flights f
        JOIN groups g ON f.group_id = g.id
        WHERE f.flight_date >= CURDATE() 
          AND f.flight_date <= DATE_ADD(CURDATE(), INTERVAL 7 DAY)
          AND g.status IN ('approved', 'in_operation', 'completed')
      `);

      stats = {
        totalGroups: totalGroups[0].count,
        totalOperations: totalOperations,
        totalPilgrims: totalPilgrims[0].count || 0,
        activeGroups: activeGroups[0].count,
        incompleteOperations: incompleteOperations[0].count,
        todaysOperations: todaysOperations[0].count,
        upcomingFlights: upcomingFlights[0].count,
        statusBreakdown: statusBreakdown.map(s => ({
          status: s.status,
          count: s.count
        }))
      };

    } else if (role === 'wakil') {
      // Wakil sees their own groups
      const [totalGroups] = await db.query('SELECT COUNT(*) as count FROM groups WHERE wakil_id = ?', [id]);
      const [draftGroups] = await db.query('SELECT COUNT(*) as count FROM groups WHERE wakil_id = ? AND status = "draft"', [id]);
      const [pendingGroups] = await db.query('SELECT COUNT(*) as count FROM groups WHERE wakil_id = ? AND status = "pending_check"', [id]);
      const [approvedGroups] = await db.query('SELECT COUNT(*) as count FROM groups WHERE wakil_id = ? AND status IN ("approved", "in_operation", "completed")', [id]);
      const [rejectedGroups] = await db.query('SELECT COUNT(*) as count FROM groups WHERE wakil_id = ? AND status = "rejected"', [id]);
      const [totalPilgrims] = await db.query('SELECT SUM(total_passengers) as count FROM groups WHERE wakil_id = ?', [id]);
      
      const [upcomingFlights] = await db.query(`
        SELECT COUNT(*) as count 
        FROM flights f
        JOIN groups g ON f.group_id = g.id
        WHERE g.wakil_id = ?
          AND f.flight_date >= CURDATE() 
          AND f.flight_date <= DATE_ADD(CURDATE(), INTERVAL 7 DAY)
          AND g.status IN ('approved', 'in_operation', 'completed')
      `, [id]);

      stats = {
        totalGroups: totalGroups[0].count,
        draftGroups: draftGroups[0].count,
        pendingGroups: pendingGroups[0].count,
        approvedGroups: approvedGroups[0].count,
        rejectedGroups: rejectedGroups[0].count,
        totalPilgrims: totalPilgrims[0].count || 0,
        upcomingFlights: upcomingFlights[0].count
      };

    } else if (role === 'checker') {
      // Checker sees pending and checked groups
      const [pendingCheck] = await db.query('SELECT COUNT(*) as count FROM groups WHERE status = "pending_check"');
      const [checked] = await db.query('SELECT COUNT(*) as count FROM groups WHERE checker_id = ?', [id]);
      const [approved] = await db.query('SELECT COUNT(*) as count FROM groups WHERE checker_id = ? AND status IN ("approved", "in_operation", "completed")', [id]);
      const [rejected] = await db.query('SELECT COUNT(*) as count FROM groups WHERE checker_id = ? AND status = "rejected"', [id]);
      const [todaysChecks] = await db.query('SELECT COUNT(*) as count FROM groups WHERE checker_id = ? AND DATE(checked_at) = CURDATE()', [id]);
      
      const [upcomingFlights] = await db.query(`
        SELECT COUNT(*) as count 
        FROM flights f
        JOIN groups g ON f.group_id = g.id
        WHERE f.flight_date >= CURDATE() 
          AND f.flight_date <= DATE_ADD(CURDATE(), INTERVAL 7 DAY)
          AND g.status IN ('approved', 'in_operation', 'completed')
      `);

      stats = {
        pendingCheck: pendingCheck[0].count,
        totalChecked: checked[0].count,
        approved: approved[0].count,
        rejected: rejected[0].count,
        todaysChecks: todaysChecks[0].count,
        upcomingFlights: upcomingFlights[0].count
      };

    } else if (role === 'amaliyat') {
      // Amaliyat sees operations
      const [assignedToMe] = await db.query('SELECT COUNT(*) as count FROM groups WHERE amaliyat_id = ? AND status = "in_operation"', [id]);
      const [completedByMe] = await db.query('SELECT COUNT(*) as count FROM groups WHERE amaliyat_id = ? AND status = "completed"', [id]);
      const [totalOperations] = await db.query('SELECT COUNT(*) as count FROM groups WHERE amaliyat_id = ?', [id]);
      const [pendingOperations] = await db.query('SELECT COUNT(*) as count FROM groups WHERE status = "approved"');
      const [todaysCompleted] = await db.query('SELECT COUNT(*) as count FROM groups WHERE amaliyat_id = ? AND status = "completed" AND DATE(updated_at) = CURDATE()', [id]);
      
      const [upcomingFlights] = await db.query(`
        SELECT COUNT(*) as count 
        FROM flights f
        JOIN groups g ON f.group_id = g.id
        WHERE f.flight_date >= CURDATE() 
          AND f.flight_date <= DATE_ADD(CURDATE(), INTERVAL 7 DAY)
          AND g.status IN ('approved', 'in_operation', 'completed')
      `);

      stats = {
        assignedToMe: assignedToMe[0].count,
        completedByMe: completedByMe[0].count,
        totalOperations: totalOperations[0].count,
        pendingOperations: pendingOperations[0].count,
        todaysCompleted: todaysCompleted[0].count,
        upcomingFlights: upcomingFlights[0].count
      };
    }

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get recent activities
// @route   GET /api/dashboard/activities
// @access  Private
exports.getRecentActivities = async (req, res, next) => {
  try {
    const { role, id } = req.user;
    const { limit = 10 } = req.query;

    let query = `
      SELECT h.*, g.group_code, g.group_name, u.full_name as user_name
      FROM status_history h
      JOIN groups g ON h.group_id = g.id
      JOIN users u ON h.changed_by = u.id
      WHERE 1=1
    `;
    const params = [];

    if (role === 'wakil') {
      query += ' AND g.wakil_id = ?';
      params.push(id);
    } else if (role === 'checker') {
      query += ' AND h.new_status IN ("pending_check", "checked", "approved", "rejected")';
    } else if (role === 'amaliyat') {
      query += ' AND (g.amaliyat_id = ? OR h.new_status IN ("approved", "in_operation", "completed"))';
      params.push(id);
    }

    query += ' ORDER BY h.created_at DESC LIMIT ?';
    params.push(parseInt(limit));

    const [activities] = await db.query(query, params);

    res.json({
      success: true,
      data: activities
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get charts data for analytics
// @route   GET /api/dashboard/charts
// @access  Private (Admin)
exports.getChartsData = async (req, res, next) => {
  try {
    // Groups by status (Pie/Donut chart)
    const [groupsByStatus] = await db.query(`
      SELECT status, COUNT(*) as count
      FROM groups
      GROUP BY status
    `);

    // Groups by month (Line/Bar chart)
    const [groupsByMonth] = await db.query(`
      SELECT 
        DATE_FORMAT(created_at, '%Y-%m') as month,
        COUNT(*) as count
      FROM groups
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
      GROUP BY month
      ORDER BY month
    `);

    // Pilgrims by nationality (Bar chart)
    const [pilgrimsByNationality] = await db.query(`
      SELECT nationality, SUM(total_passengers) as count
      FROM groups
      GROUP BY nationality
      ORDER BY count DESC
      LIMIT 10
    `);

    // Operations by wakil (Bar chart)
    const [operationsByWakil] = await db.query(`
      SELECT u.full_name, COUNT(g.id) as count
      FROM users u
      LEFT JOIN groups g ON u.id = g.wakil_id
      WHERE u.role = 'wakil' AND u.is_active = TRUE
      GROUP BY u.id, u.full_name
      ORDER BY count DESC
    `);

    // Completion rate (Percentage)
    const [completionRate] = await db.query(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed
      FROM groups
    `);

    // Monthly pilgrims trend
    const [pilgrimsTrend] = await db.query(`
      SELECT 
        DATE_FORMAT(created_at, '%Y-%m') as month,
        SUM(total_passengers) as count
      FROM groups
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
      GROUP BY month
      ORDER BY month
    `);

    // Service mode distribution
    const [serviceMode] = await db.query(`
      SELECT service_mode, COUNT(*) as count
      FROM groups
      GROUP BY service_mode
    `);

    res.json({
      success: true,
      data: {
        groupsByStatus,
        groupsByMonth,
        pilgrimsByNationality,
        operationsByWakil,
        completionRate: completionRate[0],
        pilgrimsTrend,
        serviceMode
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get upcoming flights
// @route   GET /api/dashboard/upcoming-flights
// @access  Private
exports.getUpcomingFlights = async (req, res, next) => {
  try {
    const { role, id } = req.user;
    const { days = 7 } = req.query;

    let query = `
      SELECT f.*, g.group_code, g.group_name, g.total_passengers
      FROM flights f
      JOIN groups g ON f.group_id = g.id
      WHERE f.flight_date >= CURDATE() 
        AND f.flight_date <= DATE_ADD(CURDATE(), INTERVAL ? DAY)
        AND g.status IN ('approved', 'in_operation', 'completed')
    `;
    const params = [parseInt(days)];

    // Filter by role
    if (role === 'wakil') {
      query += ' AND g.wakil_id = ?';
      params.push(id);
    } else if (role === 'amaliyat') {
      // Amaliyat sees all operational flights
      query += ' AND g.status IN ("approved", "in_operation", "completed")';
    }
    // checker and admin see all flights

    query += ' ORDER BY f.flight_date, f.etd';

    const [flights] = await db.query(query, params);

    res.json({
      success: true,
      count: flights.length,
      data: flights
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get contact representatives
// @route   GET /api/dashboard/contacts
// @access  Private
exports.getContacts = async (req, res, next) => {
  try {
    const [contacts] = await db.query(`
      SELECT * FROM contact_representatives 
      WHERE is_active = TRUE 
      ORDER BY location
    `);

    res.json({
      success: true,
      data: contacts
    });
  } catch (error) {
    next(error);
  }
};
