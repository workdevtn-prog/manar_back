const db = require('../config/database');

// Get notification counts for all pages
// Shows notification (+1) whenever something NEW is added/created/updated on any page
// Notification clears when user visits that page
const getNotificationCounts = async (req, res) => {
  try {
    const lastVisited = req.query.lastVisited ? JSON.parse(req.query.lastVisited) : {};
    const counts = {};

    // My Groups - count NEW groups (any status change or new group)
    if (lastVisited['/groups']) {
      const [groupsCount] = await db.query(`
        SELECT COUNT(*) as count FROM \`groups\` 
        WHERE updated_at > ?
      `, [lastVisited['/groups']]);
      counts['/groups'] = groupsCount[0].count;
    }

    // Pending Check - count groups with status 'pending_checker' updated since last visit
    if (lastVisited['/checker/pending']) {
      const [checkerCount] = await db.query(`
        SELECT COUNT(*) as count FROM \`groups\` 
        WHERE status = 'pending_checker' AND updated_at > ?
      `, [lastVisited['/checker/pending']]);
      counts['/checker/pending'] = checkerCount[0].count;
    }

    // Amaliyat Review - count approved groups updated since last visit
    if (lastVisited['/amaliyat']) {
      const [amaliyatCount] = await db.query(`
        SELECT COUNT(*) as count FROM \`groups\` 
        WHERE status = 'approved' AND updated_at > ?
      `, [lastVisited['/amaliyat']]);
      counts['/amaliyat'] = amaliyatCount[0].count;
    }

    // Operations - count NEW umrah activities created since last visit
    if (lastVisited['/operations']) {
      const [operationsCount] = await db.query(`
        SELECT COUNT(*) as count FROM umrah_activities 
        WHERE created_at > ?
      `, [lastVisited['/operations']]);
      counts['/operations'] = operationsCount[0].count;
    }

    // All Operations - count NEW activities in schedule
    if (lastVisited['/all-operations']) {
      const [allOpsCount] = await db.query(`
        SELECT COUNT(*) as count FROM umrah_activities 
        WHERE created_at > ?
      `, [lastVisited['/all-operations']]);
      counts['/all-operations'] = allOpsCount[0].count;
    }

    // Responsible Tasks - count NEW tasks assigned
    if (lastVisited['/responsible-tasks']) {
      const [tasksCount] = await db.query(`
        SELECT COUNT(*) as count FROM umrah_activities 
        WHERE responsible_name IS NOT NULL AND created_at > ?
      `, [lastVisited['/responsible-tasks']]);
      counts['/responsible-tasks'] = tasksCount[0].count;
    }

    // Calendar - count NEW events/activities
    if (lastVisited['/calendar']) {
      const [calendarCount] = await db.query(`
        SELECT COUNT(*) as count FROM umrah_activities 
        WHERE created_at > ?
      `, [lastVisited['/calendar']]);
      counts['/calendar'] = calendarCount[0].count;
    }

    // Hotels - count NEW hotels added
    if (lastVisited['/company/hotels']) {
      const [hotelsCount] = await db.query(`
        SELECT COUNT(*) as count FROM hotels 
        WHERE created_at > ?
      `, [lastVisited['/company/hotels']]);
      counts['/company/hotels'] = hotelsCount[0].count;
    }

    // Transport Companies - count NEW transport companies or vehicles
    if (lastVisited['/company/transport']) {
      const [transportCount] = await db.query(`
        SELECT COUNT(*) as count FROM transport_companies 
        WHERE created_at > ?
      `, [lastVisited['/company/transport']]);
      counts['/company/transport'] = transportCount[0].count;
    }

    // Recycle Bin - count NEW deleted items
    if (lastVisited['/recycle-bin']) {
      const [recycleCount] = await db.query(`
        SELECT COUNT(*) as count FROM \`groups\` 
        WHERE is_deleted = 1 AND updated_at > ?
      `, [lastVisited['/recycle-bin']]);
      counts['/recycle-bin'] = recycleCount[0].count;
    }

    // Messages - count unread messages
    if (lastVisited['/messages']) {
      const [messagesCount] = await db.query(`
        SELECT COUNT(*) as count FROM messages 
        WHERE receiver_id = (SELECT id FROM users LIMIT 1) AND is_read = FALSE
      `);
      counts['/messages'] = messagesCount[0].count;
    }

    res.json({
      success: true,
      data: counts
    });

  } catch (error) {
    console.error('Error fetching notification counts:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notification counts',
      error: error.message
    });
  }
};

module.exports = {
  getNotificationCounts
};
