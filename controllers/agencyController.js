const db = require('../config/database');

// @desc    Get all agencies
// @route   GET /api/agencies
// @access  Private (Admin)
exports.getAllAgencies = async (req, res, next) => {
  try {
    const [agencies] = await db.query(`
      SELECT a.*, 
             COUNT(DISTINCT u.id) as user_count,
             COUNT(DISTINCT g.id) as group_count
      FROM agencies a
      LEFT JOIN users u ON a.id = u.agency_id AND u.is_active = TRUE
      LEFT JOIN groups g ON u.id = g.wakil_id
      GROUP BY a.id
      ORDER BY a.created_at DESC
    `);

    res.json({
      success: true,
      count: agencies.length,
      data: agencies
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single agency
// @route   GET /api/agencies/:id
// @access  Private (Admin)
exports.getAgency = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [agencies] = await db.query(
      'SELECT * FROM agencies WHERE id = ?',
      [id]
    );

    if (agencies.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Agency not found'
      });
    }

    // Get agency users
    const [users] = await db.query(
      'SELECT id, username, email, full_name, role, is_active FROM users WHERE agency_id = ?',
      [id]
    );

    res.json({
      success: true,
      data: {
        ...agencies[0],
        users
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create agency
// @route   POST /api/agencies
// @access  Private (Admin)
exports.createAgency = async (req, res, next) => {
  try {
    const { agency_name, agency_code, email, phone_number, address, nationality } = req.body;

    if (!agency_name || !agency_code) {
      return res.status(400).json({
        success: false,
        message: 'Agency name and code are required'
      });
    }

    // Check if agency code already exists
    const [existing] = await db.query(
      'SELECT id FROM agencies WHERE agency_code = ? OR agency_name = ?',
      [agency_code, agency_name]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Agency with this code or name already exists'
      });
    }

    const [result] = await db.query(
      `INSERT INTO agencies (agency_name, agency_code, email, phone_number, address, nationality) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [agency_name, agency_code, email, phone_number, address, nationality || null]
    );

    // Log activity
    await db.query(
      `INSERT INTO user_activity_logs (user_id, agency_id, action_type, entity_type, entity_id, description, ip_address)
       VALUES (?, ?, 'CREATE', 'AGENCY', ?, ?, ?)`,
      [req.user.id, req.user.agency_id, result.insertId, 
       `Created agency ${agency_name} (${agency_code})`, req.ip]
    );

    res.status(201).json({
      success: true,
      message: 'Agency created successfully',
      data: {
        id: result.insertId,
        agency_name,
        agency_code
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update agency
// @route   PUT /api/agencies/:id
// @access  Private (Admin)
exports.updateAgency = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { agency_name, agency_code, email, phone_number, address, nationality } = req.body;

    const [agencies] = await db.query('SELECT * FROM agencies WHERE id = ?', [id]);

    if (agencies.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Agency not found'
      });
    }

    // Check for duplicate names/codes
    if (agency_name || agency_code) {
      const [existing] = await db.query(
        'SELECT id FROM agencies WHERE (agency_code = ? OR agency_name = ?) AND id != ?',
        [agency_code || '', agency_name || '', id]
      );

      if (existing.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'Agency code or name already exists'
        });
      }
    }

    let query = 'UPDATE agencies SET ';
    const params = [];
    const updates = [];

    if (agency_name) {
      updates.push('agency_name = ?');
      params.push(agency_name);
    }
    if (agency_code) {
      updates.push('agency_code = ?');
      params.push(agency_code);
    }
    if (email !== undefined) {
      updates.push('email = ?');
      params.push(email);
    }
    if (phone_number !== undefined) {
      updates.push('phone_number = ?');
      params.push(phone_number);
    }
    if (address !== undefined) {
      updates.push('address = ?');
      params.push(address);
    }
    if (nationality !== undefined) {
      updates.push('nationality = ?');
      params.push(nationality);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    query += updates.join(', ') + ' WHERE id = ?';
    params.push(id);

    await db.query(query, params);

    // Log activity
    await db.query(
      `INSERT INTO user_activity_logs (user_id, agency_id, action_type, entity_type, entity_id, description, old_value, new_value, ip_address)
       VALUES (?, ?, 'UPDATE', 'AGENCY', ?, ?, ?, ?, ?)`,
      [req.user.id, req.user.agency_id, id, 
       `Updated agency ${agency_name || agencies[0].agency_name}`,
       JSON.stringify(agencies[0]),
       JSON.stringify({ agency_name, agency_code, email, phone_number, address }),
       req.ip]
    );

    res.json({
      success: true,
      message: 'Agency updated successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete agency
// @route   DELETE /api/agencies/:id
// @access  Private (Admin)
exports.deleteAgency = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [agencies] = await db.query('SELECT * FROM agencies WHERE id = ?', [id]);

    if (agencies.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Agency not found'
      });
    }

    // Check if agency has users
    const [users] = await db.query('SELECT COUNT(*) as count FROM users WHERE agency_id = ?', [id]);

    if (users[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete agency with existing users. Please reassign users first.'
      });
    }

    // Log activity before deletion
    await db.query(
      `INSERT INTO user_activity_logs (user_id, agency_id, action_type, entity_type, entity_id, description, ip_address)
       VALUES (?, ?, 'DELETE', 'AGENCY', ?, ?, ?)`,
      [req.user.id, req.user.agency_id, id, 
       `Deleted agency ${agencies[0].agency_name}`, req.ip]
    );

    await db.query('DELETE FROM agencies WHERE id = ?', [id]);

    res.json({
      success: true,
      message: 'Agency deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get agency statistics
// @route   GET /api/agencies/:id/stats
// @access  Private (Admin)
exports.getAgencyStats = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [stats] = await db.query(`
      SELECT 
        COUNT(DISTINCT u.id) as total_users,
        COUNT(DISTINCT g.id) as total_groups,
        COUNT(DISTINCT CASE WHEN g.status = 'approved' THEN g.id END) as approved_groups,
        COUNT(DISTINCT CASE WHEN g.status = 'pending' THEN g.id END) as pending_groups,
        0 as total_revenue
      FROM agencies a
      LEFT JOIN users u ON a.id = u.agency_id
      LEFT JOIN groups g ON u.id = g.wakil_id
      WHERE a.id = ?
    `, [id]);

    res.json({
      success: true,
      data: stats[0]
    });
  } catch (error) {
    next(error);
  }
};

module.exports = exports;
