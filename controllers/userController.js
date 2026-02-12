const db = require('../config/database');
const bcrypt = require('bcryptjs');

// @desc    Get all users
// @route   GET /api/users
// @access  Private (Admin)
exports.getAllUsers = async (req, res, next) => {
  try {
    const { role, is_active, agency_id, is_blocked } = req.query;

    let query = `
      SELECT u.id, u.username, u.email, u.full_name, u.last_name, u.role, u.phone, u.phone_number,
             u.is_active, u.is_blocked, u.is_vip, u.agent_code, u.agency_id, u.created_at,
             a.agency_name, a.agency_code
      FROM users u
      LEFT JOIN agencies a ON u.agency_id = a.id
      WHERE 1=1
    `;
    const params = [];

    if (role) {
      query += ' AND u.role = ?';
      params.push(role);
    }

    if (is_active !== undefined) {
      query += ' AND u.is_active = ?';
      params.push(is_active === 'true' || is_active === '1');
    }

    if (is_blocked !== undefined) {
      query += ' AND u.is_blocked = ?';
      params.push(is_blocked === 'true' || is_blocked === '1');
    }

    if (agency_id) {
      query += ' AND u.agency_id = ?';
      params.push(agency_id);
    }

    query += ' ORDER BY u.created_at DESC';

    const [users] = await db.query(query, params);

    res.json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single user
// @route   GET /api/users/:id
// @access  Private (Admin)
exports.getUser = async (req, res, next) => {
  try {
    const [users] = await db.query(
      'SELECT id, username, email, full_name, role, phone, is_active, created_at FROM users WHERE id = ?',
      [req.params.id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: users[0]
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create user
// @route   POST /api/users
// @access  Private (Admin)
exports.createUser = async (req, res, next) => {
  try {
    const { username, email, password, full_name, last_name, role, phone, phone_number, agency_id, is_vip, agent_code } = req.body;

    // Validate required fields
    if (!username || !email || !password || !full_name || !role) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields'
      });
    }

    // Check if user exists
    const [existingUser] = await db.query(
      'SELECT id FROM users WHERE email = ? OR username = ?',
      [email, username]
    );

    if (existingUser.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'User with this email or username already exists'
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await db.query(
      `INSERT INTO users (username, email, password, full_name, last_name, role, phone, phone_number, agency_id, is_vip, agent_code) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [username, email, hashedPassword, full_name, last_name, role, phone, phone_number, agency_id || null, is_vip || false, agent_code || null]
    );

    // Log activity
    if (req.user) {
      await db.query(
        `INSERT INTO user_activity_logs (user_id, agency_id, action_type, entity_type, entity_id, description, ip_address)
         VALUES (?, ?, 'CREATE', 'USER', ?, ?, ?)`,
        [req.user.id, req.user.agency_id, result.insertId, 
         `Created user ${username} with role ${role}`, req.ip]
      );
    }

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: {
        id: result.insertId,
        username,
        email,
        full_name,
        last_name,
        role,
        agency_id
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private (Admin)
exports.updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { username, email, full_name, role, phone, is_active, password, is_vip, agent_code } = req.body;

    const [users] = await db.query('SELECT id FROM users WHERE id = ?', [id]);

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if email/username is taken by another user
    if (email || username) {
      const [existingUser] = await db.query(
        'SELECT id FROM users WHERE (email = ? OR username = ?) AND id != ?',
        [email || '', username || '', id]
      );

      if (existingUser.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Email or username already exists'
        });
      }
    }

    let query = 'UPDATE users SET ';
    const params = [];
    const updates = [];

    if (username) {
      updates.push('username = ?');
      params.push(username);
    }
    if (email) {
      updates.push('email = ?');
      params.push(email);
    }
    if (full_name) {
      updates.push('full_name = ?');
      params.push(full_name);
    }
    if (role) {
      updates.push('role = ?');
      params.push(role);
    }
    if (phone !== undefined) {
      updates.push('phone = ?');
      params.push(phone);
    }
    if (is_active !== undefined) {
      updates.push('is_active = ?');
      params.push(is_active);
    }
    if (is_vip !== undefined) {
      updates.push('is_vip = ?');
      params.push(is_vip);
    }
    if (agent_code !== undefined) {
      updates.push('agent_code = ?');
      params.push(agent_code);
    }
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      updates.push('password = ?');
      params.push(hashedPassword);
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

    res.json({
      success: true,
      message: 'User updated successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private (Admin)
exports.deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Prevent admin from deleting themselves
    if (parseInt(id) === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete your own account'
      });
    }

    const [users] = await db.query('SELECT id FROM users WHERE id = ?', [id]);

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    await db.query('DELETE FROM users WHERE id = ?', [id]);

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get users by role
// @route   GET /api/users/role/:role
// @access  Private
exports.getUsersByRole = async (req, res, next) => {
  try {
    const { role } = req.params;

    const [users] = await db.query(
      'SELECT id, username, full_name, email FROM users WHERE role = ? AND is_active = TRUE',
      [role]
    );

    res.json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Change user password
// @route   PUT /api/users/:id/password
// @access  Private (Admin or Self)
exports.changePassword = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { current_password, new_password } = req.body;

    if (!new_password) {
      return res.status(400).json({
        success: false,
        message: 'New password is required'
      });
    }

    // Check if user is changing own password
    const isOwnPassword = parseInt(id) === req.user.id;

    if (isOwnPassword && !current_password) {
      return res.status(400).json({
        success: false,
        message: 'Current password is required'
      });
    }

    const [users] = await db.query('SELECT password FROM users WHERE id = ?', [id]);

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Verify current password if user is changing own password
    if (isOwnPassword) {
      const isValidPassword = await bcrypt.compare(current_password, users[0].password);
      if (!isValidPassword) {
        return res.status(401).json({
          success: false,
          message: 'Current password is incorrect'
        });
      }
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(new_password, 10);

    // Update password
    await db.query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, id]);

    // Log activity
    await db.query(
      `INSERT INTO user_activity_logs (user_id, agency_id, action_type, entity_type, entity_id, description, ip_address)
       VALUES (?, ?, 'UPDATE', 'USER', ?, ?, ?)`,
      [req.user.id, req.user.agency_id, id, `Password changed for user ID ${id}`, req.ip]
    );

    res.json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Block/Unblock user
// @route   PUT /api/users/:id/block
// @access  Private (Admin)
exports.toggleBlockUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { is_blocked } = req.body;

    // Prevent admin from blocking themselves
    if (parseInt(id) === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Cannot block your own account'
      });
    }

    const [users] = await db.query('SELECT id, username FROM users WHERE id = ?', [id]);

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    await db.query('UPDATE users SET is_blocked = ? WHERE id = ?', [is_blocked, id]);

    // Log activity
    const action = is_blocked ? 'BLOCK' : 'UNBLOCK';
    await db.query(
      `INSERT INTO user_activity_logs (user_id, agency_id, action_type, entity_type, entity_id, description, ip_address)
       VALUES (?, ?, ?, 'USER', ?, ?, ?)`,
      [req.user.id, req.user.agency_id, action, id, 
       `User ${users[0].username} ${is_blocked ? 'blocked' : 'unblocked'}`, req.ip]
    );

    res.json({
      success: true,
      message: `User ${is_blocked ? 'blocked' : 'unblocked'} successfully`
    });
  } catch (error) {
    next(error);
  }
};
