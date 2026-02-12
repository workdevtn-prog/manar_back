const db = require('../config/database');

// @desc    Get comprehensive dashboard analytics
// @route   GET /api/analytics/dashboard
// @access  Private (Admin)
exports.getDashboardAnalytics = async (req, res, next) => {
  try {
    const { start_date, end_date, agency_id } = req.query;

    let dateFilter = '';
    let params = [];

    if (start_date && end_date) {
      dateFilter = ' AND g.created_at BETWEEN ? AND ?';
      params.push(start_date, end_date);
    }

    let agencyFilter = '';
    if (agency_id) {
      agencyFilter = ' AND u.agency_id = ?';
      params.push(agency_id);
    }

    // Overall statistics
    const [overallStats] = await db.query(`
      SELECT 
        COUNT(DISTINCT g.id) as total_groups,
        COUNT(DISTINCT CASE WHEN g.status = 'approved' THEN g.id END) as approved_groups,
        COUNT(DISTINCT CASE WHEN g.status = 'pending' THEN g.id END) as pending_groups,
        COUNT(DISTINCT CASE WHEN g.status = 'rejected' THEN g.id END) as rejected_groups,
        0 as total_cost,
        0 as total_revenue,
        0 as total_profit,
        0 as avg_profit_per_group,
        COUNT(DISTINCT g.agent_name) as total_agents
      FROM groups g
      LEFT JOIN users u ON g.wakil_id = u.id
      WHERE 1=1 ${dateFilter} ${agencyFilter}
    `, params);

    res.json({
      success: true,
      data: overallStats[0]
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get monthly operations statistics
// @route   GET /api/analytics/monthly
// @access  Private (Admin)
exports.getMonthlyStats = async (req, res, next) => {
  try {
    const { year = new Date().getFullYear(), agency_id } = req.query;

    let agencyFilter = '';
    const params = [year];

    if (agency_id) {
      agencyFilter = ' AND u.agency_id = ?';
      params.push(agency_id);
    }

    const [monthlyStats] = await db.query(`
      SELECT 
        MONTH(g.created_at) as month,
        MONTHNAME(g.created_at) as month_name,
        COUNT(g.id) as total_groups,
        COUNT(CASE WHEN g.status = 'approved' THEN 1 END) as approved_groups,
        0 as revenue,
        0 as profit
      FROM groups g
      LEFT JOIN users u ON g.wakil_id = u.id
      WHERE YEAR(g.created_at) = ? ${agencyFilter}
      GROUP BY MONTH(g.created_at), MONTHNAME(g.created_at)
      ORDER BY month
    `, params);

    res.json({
      success: true,
      data: monthlyStats
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get agency performance comparison
// @route   GET /api/analytics/agencies
// @access  Private (Admin)
exports.getAgencyPerformance = async (req, res, next) => {
  try {
    const { start_date, end_date } = req.query;

    let dateFilter = '';
    const params = [];

    if (start_date && end_date) {
      dateFilter = ' AND g.created_at BETWEEN ? AND ?';
      params.push(start_date, end_date);
    }

    const [agencyStats] = await db.query(`
      SELECT 
        a.id,
        a.agency_name,
        a.agency_code,
        COUNT(DISTINCT g.id) as total_groups,
        COUNT(DISTINCT CASE WHEN g.status = 'approved' THEN g.id END) as approved_groups,
        COUNT(DISTINCT CASE WHEN g.status = 'pending' THEN g.id END) as pending_groups,
        0 as total_revenue,
        0 as total_profit,
        0 as avg_profit_per_group,
        COUNT(DISTINCT g.agent_name) as unique_agents
      FROM agencies a
      LEFT JOIN users u ON a.id = u.agency_id
      LEFT JOIN groups g ON u.id = g.wakil_id ${dateFilter.replace('g.created_at', 'g.created_at')}
      GROUP BY a.id, a.agency_name, a.agency_code
      ORDER BY total_groups DESC
    `, params);

    res.json({
      success: true,
      count: agencyStats.length,
      data: agencyStats
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get worker performance (by role and user)
// @route   GET /api/analytics/workers
// @access  Private (Admin)
exports.getWorkerPerformance = async (req, res, next) => {
  try {
    const { start_date, end_date, agency_id, role } = req.query;

    let dateFilter = '';
    let params = [];

    if (start_date && end_date) {
      dateFilter = ' AND al.created_at BETWEEN ? AND ?';
      params.push(start_date, end_date);
    }

    let agencyFilter = '';
    if (agency_id) {
      agencyFilter = ' AND u.agency_id = ?';
      params.push(agency_id);
    }

    let roleFilter = '';
    if (role) {
      roleFilter = ' AND u.role = ?';
      params.push(role);
    }

    // Worker activity performance
    const [workerStats] = await db.query(`
      SELECT 
        u.id,
        u.username,
        u.full_name,
        u.role,
        a.agency_name,
        COUNT(DISTINCT al.id) as total_activities,
        COUNT(DISTINCT CASE WHEN al.action_type = 'CREATE' THEN al.id END) as creates,
        COUNT(DISTINCT CASE WHEN al.action_type = 'UPDATE' THEN al.id END) as updates,
        COUNT(DISTINCT CASE WHEN al.action_type = 'DELETE' THEN al.id END) as deletes,
        COUNT(DISTINCT CASE WHEN al.action_type = 'APPROVE' THEN al.id END) as approvals,
        COUNT(DISTINCT CASE WHEN al.entity_type = 'GROUP' THEN al.id END) as group_actions,
        MAX(al.created_at) as last_activity
      FROM users u
      LEFT JOIN agencies a ON u.agency_id = a.id
      LEFT JOIN user_activity_logs al ON u.id = al.user_id ${dateFilter}
      WHERE u.is_active = TRUE ${agencyFilter} ${roleFilter}
      GROUP BY u.id, u.username, u.full_name, u.role, a.agency_name
      HAVING total_activities > 0
      ORDER BY total_activities DESC
    `, params);

    // Groups created by users (for Wakil role)
    const groupParams = [];
    let groupDateFilter = '';
    if (start_date && end_date) {
      groupDateFilter = ' AND g.created_at BETWEEN ? AND ?';
      groupParams.push(start_date, end_date);
    }

    let groupAgencyFilter = '';
    if (agency_id) {
      groupAgencyFilter = ' AND u.agency_id = ?';
      groupParams.push(agency_id);
    }

    const [groupCreators] = await db.query(`
      SELECT 
        u.id,
        u.username,
        u.full_name,
        u.role,
        a.agency_name,
        COUNT(g.id) as groups_created,
        COUNT(CASE WHEN g.status = 'approved' THEN 1 END) as approved_groups,
        0 as total_sales,
        0 as total_profit
      FROM users u
      LEFT JOIN agencies a ON u.agency_id = a.id
      LEFT JOIN groups g ON u.id = g.wakil_id ${groupDateFilter}
      WHERE u.role = 'wakil' ${groupAgencyFilter}
      GROUP BY u.id, u.username, u.full_name, u.role, a.agency_name
      HAVING groups_created > 0
      ORDER BY groups_created DESC
    `, groupParams);

    res.json({
      success: true,
      data: {
        activity_performance: workerStats,
        group_creators: groupCreators
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get order distribution analytics
// @route   GET /api/analytics/orders
// @access  Private (Admin)
exports.getOrderDistribution = async (req, res, next) => {
  try {
    const { start_date, end_date, agency_id } = req.query;

    let dateFilter = '';
    let params = [];

    if (start_date && end_date) {
      dateFilter = ' AND g.created_at BETWEEN ? AND ?';
      params.push(start_date, end_date);
    }

    let agencyFilter = '';
    if (agency_id) {
      agencyFilter = ' AND u.agency_id = ?';
      params.push(agency_id);
    }

    // Status distribution
    const [statusDist] = await db.query(`
      SELECT 
        g.status,
        COUNT(*) as count,
        0 as revenue
      FROM groups g
      LEFT JOIN users u ON g.wakil_id = u.id
      WHERE 1=1 ${dateFilter} ${agencyFilter}
      GROUP BY g.status
    `, params);

    // Distribution by nationality
    const [countryDist] = await db.query(`
      SELECT 
        g.nationality,
        COUNT(*) as count,
        0 as revenue
      FROM groups g
      LEFT JOIN users u ON g.wakil_id = u.id
      WHERE 1=1 ${dateFilter} ${agencyFilter}
      GROUP BY g.nationality
      ORDER BY count DESC
    `, params);

    // Distribution by service mode
    const [packageDist] = await db.query(`
      SELECT 
        g.service_mode,
        COUNT(*) as count,
        0 as revenue,
        0 as avg_price
      FROM groups g
      LEFT JOIN users u ON g.wakil_id = u.id
      WHERE 1=1 ${dateFilter} ${agencyFilter}
      GROUP BY g.service_mode
      ORDER BY count DESC
    `, params);

    res.json({
      success: true,
      data: {
        by_status: statusDist,
        by_country: countryDist,
        by_package: packageDist
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get revenue trends
// @route   GET /api/analytics/revenue
// @access  Private (Admin)
exports.getRevenueTrends = async (req, res, next) => {
  try {
    const { period = 'daily', start_date, end_date, agency_id } = req.query;

    let dateFilter = '';
    let params = [];

    if (start_date && end_date) {
      dateFilter = ' AND g.created_at BETWEEN ? AND ?';
      params.push(start_date, end_date);
    } else {
      // Default to last 30 days
      dateFilter = ' AND g.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)';
    }

    let agencyFilter = '';
    if (agency_id) {
      agencyFilter = ' AND u.agency_id = ?';
      params.push(agency_id);
    }

    let groupBy = 'DATE(g.created_at)';
    let selectDate = 'DATE(g.created_at) as date';

    if (period === 'weekly') {
      groupBy = 'YEARWEEK(g.created_at)';
      selectDate = 'YEARWEEK(g.created_at) as week, MIN(DATE(g.created_at)) as date';
    } else if (period === 'monthly') {
      groupBy = 'DATE_FORMAT(g.created_at, "%Y-%m")';
      selectDate = 'DATE_FORMAT(g.created_at, "%Y-%m") as month, MIN(DATE(g.created_at)) as date';
    }

    const [revenueTrend] = await db.query(`
      SELECT 
        ${selectDate},
        COUNT(g.id) as orders,
        0 as total_cost,
        0 as total_revenue,
        0 as total_profit,
        0 as avg_profit
      FROM groups g
      LEFT JOIN users u ON g.wakil_id = u.id
      WHERE g.status = 'approved' ${dateFilter} ${agencyFilter}
      GROUP BY ${groupBy}
      ORDER BY date ASC
    `, params);

    res.json({
      success: true,
      data: revenueTrend
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get top performers (agencies, users, agents)
// @route   GET /api/analytics/top-performers
// @access  Private (Admin)
exports.getTopPerformers = async (req, res, next) => {
  try {
    const { start_date, end_date, limit = 10 } = req.query;

    let dateFilter = '';
    const params = [parseInt(limit)];

    if (start_date && end_date) {
      dateFilter = ' AND g.created_at BETWEEN ? AND ?';
      params.unshift(start_date, end_date);
    }

    // Top agencies by orders
    const [topAgencies] = await db.query(`
      SELECT 
        a.agency_name,
        a.agency_code,
        COUNT(g.id) as total_orders,
        0 as total_revenue,
        0 as total_profit
      FROM agencies a
      LEFT JOIN users u ON a.id = u.agency_id
      LEFT JOIN groups g ON u.id = g.wakil_id ${dateFilter}
      WHERE g.status = 'approved'
      GROUP BY a.id, a.agency_name, a.agency_code
      ORDER BY total_orders DESC
      LIMIT ?
    `, params);

    // Top users (Wakil) by orders created
    const [topWakils] = await db.query(`
      SELECT 
        u.username,
        u.full_name,
        a.agency_name,
        COUNT(g.id) as orders_created,
        COUNT(CASE WHEN g.status = 'approved' THEN 1 END) as approved_orders,
        0 as total_sales
      FROM users u
      LEFT JOIN agencies a ON u.agency_id = a.id
      LEFT JOIN groups g ON u.id = g.wakil_id ${dateFilter}
      WHERE u.role = 'wakil' AND g.id IS NOT NULL
      GROUP BY u.id, u.username, u.full_name, a.agency_name
      ORDER BY orders_created DESC
      LIMIT ?
    `, params);

    // Top agents by orders
    const [topAgents] = await db.query(`
      SELECT 
        g.agent_name,
        COUNT(g.id) as total_orders,
        0 as total_revenue,
        0 as total_profit
      FROM groups g
      WHERE g.status = 'approved' ${dateFilter}
      GROUP BY g.agent_name
      ORDER BY total_orders DESC
      LIMIT ?
    `, params);

    res.json({
      success: true,
      data: {
        top_agencies: topAgencies,
        top_wakils: topWakils,
        top_agents: topAgents
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = exports;


