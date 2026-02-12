const db = require('../config/database');

// @desc    Approve/Reject group (Checker role)
// @route   POST /api/operations/check/:id
// @access  Private (Checker, Admin)
exports.checkGroup = async (req, res, next) => {
  const connection = await db.getConnection();
  
  try {
    const { id } = req.params;
    const { action, comment } = req.body; // action: 'approve', 'reject', or 'reopen'

    if (!['approve', 'reject', 'reopen'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid action. Must be "approve", "reject", or "reopen"'
      });
    }

    // For reopen, allow approved status
    const statusFilter = action === 'reopen' ? 'approved' : 'pending_check';
    
    const [groups] = await connection.query(
      'SELECT * FROM groups WHERE id = ? AND status = ?',
      [id, statusFilter]
    );

    if (groups.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Group not found or not in ${statusFilter} status`
      });
    }

    await connection.beginTransaction();

    const newStatus = action === 'reject' ? 'rejected' : 'pending_check';

    // Update group status (stays pending_check when approved by checker)
    await connection.query(
      `UPDATE groups SET 
        status = ?, 
        checker_id = ?,
        checked_at = ${action === 'approve' ? 'NOW()' : 'NULL'}
       WHERE id = ?`,
      [newStatus, req.user.id, id]
    );

    // Add to status history
    await connection.query(
      'INSERT INTO status_history (group_id, old_status, new_status, changed_by, comment) VALUES (?, ?, ?, ?, ?)',
      [id, statusFilter, newStatus, req.user.id, comment]
    );

    // Add remark
    if (comment) {
      await connection.query(
        'INSERT INTO remarks (group_id, user_id, remark_type, message) VALUES (?, ?, ?, ?)',
        [id, req.user.id, action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'reopened', comment]
      );
    }

    await connection.commit();

    res.json({
      success: true,
      message: `Group ${action === 'reopen' ? 'reopened' : action + 'd'} successfully`
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

// @desc    Amaliyat approve group
// @route   POST /api/operations/amaliyat-approve/:id
// @access  Private (Amaliyat, Admin)
exports.amaliyatApproveGroup = async (req, res, next) => {
  const connection = await db.getConnection();
  
  try {
    const { id } = req.params;
    const { comment } = req.body;

    const [groups] = await connection.query(
      'SELECT * FROM groups WHERE id = ? AND status = ? AND checked_at IS NOT NULL',
      [id, 'pending_check']
    );

    if (groups.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Group not found or not ready for amaliyat review'
      });
    }

    await connection.beginTransaction();

    // Update group status to approved
    await connection.query(
      `UPDATE groups SET 
        status = 'approved', 
        amaliyat_id = ?,
        approved_at = NOW()
       WHERE id = ?`,
      [req.user.id, id]
    );

    // Add to status history
    await connection.query(
      'INSERT INTO status_history (group_id, old_status, new_status, changed_by, comment) VALUES (?, ?, ?, ?, ?)',
      [id, 'pending_check', 'approved', req.user.id, comment]
    );

    // Add remark if provided
    if (comment) {
      await connection.query(
        'INSERT INTO remarks (group_id, user_id, remark_type, message) VALUES (?, ?, ?, ?)',
        [id, req.user.id, 'approved', comment]
      );
    }

    await connection.commit();

    res.json({
      success: true,
      message: 'Group approved successfully'
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

// @desc    Amaliyat reject group (sends back to checker)
// @route   POST /api/operations/amaliyat-reject/:id
// @access  Private (Amaliyat, Admin)
exports.amaliyatRejectGroup = async (req, res, next) => {
  const connection = await db.getConnection();
  
  try {
    const { id } = req.params;
    const { comment } = req.body;

    if (!comment || comment.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Comment is required when rejecting a group'
      });
    }

    const [groups] = await connection.query(
      'SELECT * FROM groups WHERE id = ? AND status = ? AND checked_at IS NOT NULL',
      [id, 'pending_check']
    );

    if (groups.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Group not found or not ready for amaliyat review'
      });
    }

    await connection.beginTransaction();

    // Clear checked_at to send back to checker (status stays pending_check)
    await connection.query(
      `UPDATE groups SET 
        checked_at = NULL,
        amaliyat_id = ?
       WHERE id = ?`,
      [req.user.id, id]
    );

    // Add remark about rejection by amaliyat
    await connection.query(
      'INSERT INTO status_history (group_id, old_status, new_status, changed_by, comment) VALUES (?, ?, ?, ?, ?)',
      [id, 'pending_check', 'pending_check', req.user.id, `[REOPENED BY AMALIYAT] ${comment}`]
    );

    // Add remark (required)
    await connection.query(
      'INSERT INTO remarks (group_id, user_id, remark_type, message) VALUES (?, ?, ?, ?)',
      [id, req.user.id, 'rejected', comment]
    );

    await connection.commit();

    res.json({
      success: true,
      message: 'Group sent back to checker for review'
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

// @desc    Assign group to amaliyat
// @route   POST /api/operations/assign/:id
// @access  Private (Admin, Checker)
exports.assignToAmaliyat = async (req, res, next) => {
  const connection = await db.getConnection();
  
  try {
    const { id } = req.params;
    const { amaliyat_id } = req.body;

    // Verify amaliyat user exists
    const [users] = await connection.query(
      'SELECT id FROM users WHERE id = ? AND role = "amaliyat" AND is_active = TRUE',
      [amaliyat_id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Amaliyat user not found or inactive'
      });
    }

    const [groups] = await connection.query(
      'SELECT * FROM groups WHERE id = ? AND status = "approved"',
      [id]
    );

    if (groups.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Group not found or not approved'
      });
    }

    await connection.beginTransaction();

    await connection.query(
      'UPDATE groups SET amaliyat_id = ?, status = "in_operation" WHERE id = ?',
      [amaliyat_id, id]
    );

    await connection.query(
      'INSERT INTO status_history (group_id, old_status, new_status, changed_by) VALUES (?, ?, ?, ?)',
      [id, 'approved', 'in_operation', req.user.id]
    );

    await connection.commit();

    res.json({
      success: true,
      message: 'Group assigned to amaliyat successfully'
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

// @desc    Complete operation
// @route   POST /api/operations/complete/:id
// @access  Private (Amaliyat, Admin)
exports.completeOperation = async (req, res, next) => {
  const connection = await db.getConnection();
  
  try {
    const { id } = req.params;
    const { comment } = req.body;

    const [groups] = await connection.query(
      'SELECT * FROM groups WHERE id = ? AND status = "in_operation"',
      [id]
    );

    if (groups.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Group not found or not in operation'
      });
    }

    // Verify user is assigned amaliyat or admin
    if (req.user.role === 'amaliyat' && groups[0].amaliyat_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to complete this operation'
      });
    }

    await connection.beginTransaction();

    await connection.query(
      'UPDATE groups SET status = "completed" WHERE id = ?',
      [id]
    );

    await connection.query(
      'INSERT INTO status_history (group_id, old_status, new_status, changed_by, comment) VALUES (?, ?, ?, ?, ?)',
      [id, 'in_operation', 'completed', req.user.id, comment]
    );

    if (comment) {
      await connection.query(
        'INSERT INTO remarks (group_id, user_id, remark_type, message) VALUES (?, ?, ?, ?)',
        [id, req.user.id, 'info', comment]
      );
    }

    await connection.commit();

    res.json({
      success: true,
      message: 'Operation completed successfully'
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

// @desc    Add remark/comment
// @route   POST /api/operations/remark/:id
// @access  Private
exports.addRemark = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { remark_type, message } = req.body;

    if (!message) {
      return res.status(400).json({
        success: false,
        message: 'Message is required'
      });
    }

    // Verify group exists
    const [groups] = await db.query('SELECT id FROM groups WHERE id = ?', [id]);

    if (groups.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    await db.query(
      'INSERT INTO remarks (group_id, user_id, remark_type, message) VALUES (?, ?, ?, ?)',
      [id, req.user.id, remark_type || 'info', message]
    );

    res.status(201).json({
      success: true,
      message: 'Remark added successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all remarks for a group
// @route   GET /api/operations/remarks/:id
// @access  Private
exports.getRemarks = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [remarks] = await db.query(
      `SELECT r.*, u.full_name as user_name, u.role as user_role
       FROM remarks r
       JOIN users u ON r.user_id = u.id
       WHERE r.group_id = ?
       ORDER BY r.created_at DESC`,
      [id]
    );

    res.json({
      success: true,
      data: remarks
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update activity status
// @route   PUT /api/operations/activity-status
// @access  Private (Amaliyat, Admin)
exports.updateActivityStatus = async (req, res, next) => {
  try {
    const { activityId, activityType, status } = req.body;

    if (!activityId || !activityType || !status) {
      return res.status(400).json({
        success: false,
        message: 'Activity ID, type, and status are required'
      });
    }

    const validStatuses = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status value'
      });
    }

    let query;
    let tableName;
    let statusColumn = 'status';

    // Determine which table and column to update
    switch (activityType) {
      case 'flight':
        tableName = 'flights';
        break;
      case 'hotel-checkin':
        tableName = 'hotels';
        statusColumn = 'checkin_status';
        break;
      case 'hotel-checkout':
        tableName = 'hotels';
        statusColumn = 'checkout_status';
        break;
      case 'transport':
        tableName = 'transportation';
        break;
      case 'activity':
        tableName = 'umrah_activities';
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid activity type'
        });
    }

    query = `UPDATE ${tableName} SET ${statusColumn} = ? WHERE id = ?`;
    await db.query(query, [status, activityId]);

    res.json({
      success: true,
      message: 'Activity status updated successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update transport vehicle assignment
// @route   PUT /api/operations/transport/:id/vehicle
// @access  Private (Amaliyat, Admin)
exports.updateTransportVehicle = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { vehicle_type } = req.body;

    if (!vehicle_type) {
      return res.status(400).json({
        success: false,
        message: 'Vehicle type is required'
      });
    }

    await db.query(
      'UPDATE transportation SET vehicle_type = ? WHERE id = ?',
      [vehicle_type, id]
    );

    res.json({
      success: true,
      message: 'Vehicle assigned successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update flight details
// @route   PUT /api/operations/flight/:id
// @access  Private (Amaliyat, Admin)
exports.updateFlight = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { flight_date, etd, eta, flight_number, airline_name, from_airport, to_airport, responsible_id } = req.body;

    const updates = {};
    if (flight_date) updates.flight_date = flight_date;
    if (etd) updates.etd = etd;
    if (eta) updates.eta = eta;
    if (flight_number) updates.flight_number = flight_number;
    if (airline_name) updates.airline_name = airline_name;
    if (from_airport) updates.from_airport = from_airport;
    if (to_airport) updates.to_airport = to_airport;
    if (responsible_id !== undefined) updates.responsible_id = responsible_id;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    const setClause = Object.keys(updates).map(key => `${key} = ?`).join(', ');
    const values = [...Object.values(updates), id];

    await db.query(`UPDATE flights SET ${setClause} WHERE id = ?`, values);

    res.json({
      success: true,
      message: 'Flight updated successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update hotel details
// @route   PUT /api/operations/hotel/:id
// @access  Private (Amaliyat, Admin)
exports.updateHotel = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { check_in, check_out, hotel_name, city, room_type, meal_plan, responsible_id } = req.body;

    const updates = {};
    if (check_in) updates.check_in = check_in;
    if (check_out) updates.check_out = check_out;
    if (hotel_name) updates.hotel_name = hotel_name;
    if (city) updates.city = city;
    if (room_type) updates.room_type = room_type;
    if (meal_plan) updates.meal_plan = meal_plan;
    if (responsible_id !== undefined) updates.responsible_id = responsible_id;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    const setClause = Object.keys(updates).map(key => `${key} = ?`).join(', ');
    const values = [...Object.values(updates), id];

    await db.query(`UPDATE hotels SET ${setClause} WHERE id = ?`, values);

    res.json({
      success: true,
      message: 'Hotel updated successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update transportation details
// @route   PUT /api/operations/transportation/:id
// @access  Private (Amaliyat, Admin)
exports.updateTransportation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { transport_date, transport_time, from_location, to_location, vehicle_type, remark, driver_name, driver_phone, vehicle_matricule, responsible_id } = req.body;

    const updates = {};
    if (transport_date) updates.transport_date = transport_date;
    if (transport_time) updates.transport_time = transport_time;
    if (from_location) updates.from_location = from_location;
    if (to_location) updates.to_location = to_location;
    if (vehicle_type !== undefined) updates.vehicle_type = vehicle_type;
    if (remark !== undefined) updates.remark = remark;
    if (driver_name !== undefined) updates.driver_name = driver_name;
    if (driver_phone !== undefined) updates.driver_phone = driver_phone;
    if (vehicle_matricule !== undefined) updates.vehicle_matricule = vehicle_matricule;
    if (responsible_id !== undefined) updates.responsible_id = responsible_id;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    const setClause = Object.keys(updates).map(key => `${key} = ?`).join(', ');
    const values = [...Object.values(updates), id];

    await db.query(`UPDATE transportation SET ${setClause} WHERE id = ?`, values);

    res.json({
      success: true,
      message: 'Transportation updated successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update umrah activity details
// @route   PUT /api/operations/umrah-activity/:id
// @access  Private (Amaliyat, Admin)
exports.updateUmrahActivity = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { activity_date, activity_type, gender, number_of_people, vehicle_type, remarks, driver_name, driver_phone, vehicle_matricule, responsible_id } = req.body;

    const updates = {};
    if (activity_date) updates.activity_date = activity_date;
    if (activity_type) updates.activity_type = activity_type;
    if (gender) updates.gender = gender;
    if (number_of_people) updates.number_of_people = number_of_people;
    if (vehicle_type !== undefined) updates.vehicle_type = vehicle_type;
    if (remarks !== undefined) updates.remarks = remarks;
    if (driver_name !== undefined) updates.driver_name = driver_name;
    if (driver_phone !== undefined) updates.driver_phone = driver_phone;
    if (vehicle_matricule !== undefined) updates.vehicle_matricule = vehicle_matricule;
    if (responsible_id !== undefined) updates.responsible_id = responsible_id;
    // Note: transport_company_id not in umrah_activities table - handled in frontend state only

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    const setClause = Object.keys(updates).map(key => `${key} = ?`).join(', ');
    const values = [...Object.values(updates), id];

    await db.query(`UPDATE umrah_activities SET ${setClause} WHERE id = ?`, values);

    res.json({
      success: true,
      message: 'Umrah activity updated successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add custom activity to group
// @route   POST /api/operations/group/:groupId/custom-activity
// @access  Private (Amaliyat, Admin)
exports.addCustomActivity = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const { activity_name, activity_date, activity_time, location, description, assigned_to } = req.body;

    if (!activity_name || !activity_date) {
      return res.status(400).json({
        success: false,
        message: 'Activity name and date are required'
      });
    }

    // Verify group exists
    const [groups] = await db.query('SELECT id FROM groups WHERE id = ?', [groupId]);
    if (groups.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Insert custom activity as a special umrah_activity record with type "custom"
    await db.query(
      `INSERT INTO umrah_activities 
       (group_id, activity_type, activity_date, gender, number_of_people, remarks, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        groupId, 
        'custom', 
        activity_date,
        'both',
        1,
        JSON.stringify({
          custom_name: activity_name,
          time: activity_time || '09:00',
          location: location || '',
          description: description || '',
          assigned_to: assigned_to || '',
          created_by: req.user.id,
          created_at: new Date()
        }),
        'pending'
      ]
    );

    // Add remark about the custom activity
    await db.query(
      'INSERT INTO remarks (group_id, user_id, remark_type, message) VALUES (?, ?, ?, ?)',
      [groupId, req.user.id, 'info', `Custom activity added: ${activity_name} on ${activity_date}`]
    );

    res.status(201).json({
      success: true,
      message: 'Custom activity added successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add flight to group
// @route   POST /api/operations/group/:groupId/flight
// @access  Private (Amaliyat, Admin)
exports.addFlight = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const flightData = req.body;

    // Verify group exists
    const [groups] = await db.query('SELECT id FROM groups WHERE id = ?', [groupId]);
    if (groups.length === 0) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    await db.query(
      `INSERT INTO flights (group_id, flight_type, flight_number, flight_date, etd, eta, airline_name, from_airport, to_airport, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        groupId,
        flightData.flight_type || 'arrival',
        flightData.flight_number,
        flightData.flight_date,
        flightData.etd || '00:00',
        flightData.eta || '00:00',
        flightData.airline_name || '',
        flightData.from_airport,
        flightData.to_airport,
        'confirmed'
      ]
    );

    res.status(201).json({ success: true, message: 'Flight added successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Add hotel to group
// @route   POST /api/operations/group/:groupId/hotel
// @access  Private (Amaliyat, Admin)
exports.addHotel = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const hotelData = req.body;

    const [groups] = await db.query('SELECT id FROM groups WHERE id = ?', [groupId]);
    if (groups.length === 0) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    await db.query(
      `INSERT INTO hotels (group_id, hotel_name, city, check_in, check_out, duration, meal_plan, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        groupId,
        hotelData.hotel_name,
        hotelData.city || '',
        hotelData.check_in,
        hotelData.check_out,
        hotelData.duration || 1,
        hotelData.meal_plan || '',
        'confirmed'
      ]
    );

    res.status(201).json({ success: true, message: 'Hotel added successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Add transportation to group
// @route   POST /api/operations/group/:groupId/transportation
// @access  Private (Amaliyat, Admin)
exports.addTransportation = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const transportData = req.body;

    // Get group with transport company info
    const [groups] = await db.query(
      `SELECT g.*, tc.company_name, tc.id as company_id 
       FROM groups g
       LEFT JOIN transport_companies tc ON g.transport_company_id = tc.id
       WHERE g.id = ?`, 
      [groupId]
    );
    if (groups.length === 0) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    const group = groups[0];

    // Get the highest order number for this group
    const [orderResult] = await db.query(
      'SELECT COALESCE(MAX(order_number), 0) as max_order FROM transportation WHERE group_id = ?',
      [groupId]
    );
    const nextOrderNumber = orderResult[0].max_order + 1;

    await db.query(
      `INSERT INTO transportation (
        group_id, transport_date, transport_time, from_location, to_location, 
        transport_company, transport_company_id, vehicle_type, driver_name, driver_phone, 
        remark, order_number, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        groupId,
        transportData.transport_date,
        transportData.transport_time || '00:00',
        transportData.from_location,
        transportData.to_location,
        group.company_name || null,
        group.company_id || null,
        transportData.vehicle_type || null,
        transportData.driver_name || null,
        transportData.driver_phone || null,
        transportData.remark || null,
        nextOrderNumber,
        'confirmed'
      ]
    );

    res.status(201).json({ success: true, message: 'Transportation added successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Add umrah activity to group
// @route   POST /api/operations/group/:groupId/umrah-activity
// @access  Private (Amaliyat, Admin)
exports.addUmrahActivity = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const activityData = req.body;

    const [groups] = await db.query('SELECT id FROM groups WHERE id = ?', [groupId]);
    if (groups.length === 0) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    await db.query(
      `INSERT INTO umrah_activities (
        group_id, activity_type, activity_date, gender, number_of_people, 
        vehicle_type, driver_name, driver_phone, remarks, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        groupId,
        activityData.activity_type || 'umrah',
        activityData.activity_date,
        activityData.gender || 'both',
        activityData.number_of_people || 1,
        activityData.vehicle_type || null,
        activityData.driver_name || null,
        activityData.driver_phone || null,
        activityData.remarks || null,
        'confirmed'
      ]
    );

    res.status(201).json({ success: true, message: 'Umrah activity added successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete activity (soft delete to recycle bin)
// @route   DELETE /api/operations/activity
// @access  Private (Amaliyat, Admin)
exports.deleteActivity = async (req, res, next) => {
  const connection = await db.getConnection();
  
  try {
    const { activityId, activityType } = req.body;

    await connection.beginTransaction();

    let activityData;
    let tableName;

    // Get activity data based on type
    switch (activityType) {
      case 'flight':
        tableName = 'flights';
        [activityData] = await connection.query('SELECT * FROM flights WHERE id = ?', [activityId]);
        break;
      case 'hotel':
        tableName = 'hotels';
        [activityData] = await connection.query('SELECT * FROM hotels WHERE id = ?', [activityId]);
        break;
      case 'transport':
        tableName = 'transportation';
        [activityData] = await connection.query('SELECT * FROM transportation WHERE id = ?', [activityId]);
        break;
      case 'umrah':
        tableName = 'umrah_activities';
        [activityData] = await connection.query('SELECT * FROM umrah_activities WHERE id = ?', [activityId]);
        break;
      default:
        return res.status(400).json({ success: false, message: 'Invalid activity type' });
    }

    if (!activityData || activityData.length === 0) {
      return res.status(404).json({ success: false, message: 'Activity not found' });
    }

    // Store in recycle bin
    await connection.query(
      `INSERT INTO deleted_activities (activity_id, activity_type, activity_data, deleted_by, deleted_at, expires_at) 
       VALUES (?, ?, ?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY))`,
      [activityId, activityType, JSON.stringify(activityData[0]), req.user.id]
    );

    // Delete from original table
    await connection.query(`DELETE FROM ${tableName} WHERE id = ?`, [activityId]);

    await connection.commit();

    res.json({ success: true, message: 'Activity moved to recycle bin' });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

// @desc    Get recycle bin contents
// @route   GET /api/operations/recycle-bin
// @access  Private (Amaliyat, Admin)
exports.getRecycleBin = async (req, res, next) => {
  try {
    const [items] = await db.query(
      `SELECT da.*, u.full_name as deleted_by_name 
       FROM deleted_activities da
       LEFT JOIN users u ON da.deleted_by = u.id
       WHERE da.expires_at > NOW()
       ORDER BY da.deleted_at DESC`
    );

    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
};

// @desc    Restore activity from recycle bin
// @route   POST /api/operations/recycle-bin/restore/:id
// @access  Private (Amaliyat, Admin)
exports.restoreActivity = async (req, res, next) => {
  const connection = await db.getConnection();
  
  try {
    const { id } = req.params;

    await connection.beginTransaction();

    // Get deleted activity
    const [items] = await connection.query('SELECT * FROM deleted_activities WHERE id = ?', [id]);
    if (items.length === 0) {
      return res.status(404).json({ success: false, message: 'Activity not found in recycle bin' });
    }

    const item = items[0];
    const activityData = JSON.parse(item.activity_data);
    delete activityData.id; // Let DB assign new ID

    // Restore to original table
    switch (item.activity_type) {
      case 'flight':
        await connection.query('INSERT INTO flights SET ?', activityData);
        break;
      case 'hotel':
        await connection.query('INSERT INTO hotels SET ?', activityData);
        break;
      case 'transport':
        await connection.query('INSERT INTO transportation SET ?', activityData);
        break;
      case 'umrah':
        await connection.query('INSERT INTO umrah_activities SET ?', activityData);
        break;
    }

    // Remove from recycle bin
    await connection.query('DELETE FROM deleted_activities WHERE id = ?', [id]);

    await connection.commit();

    res.json({ success: true, message: 'Activity restored successfully' });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

// @desc    Permanently delete activity from recycle bin
// @route   DELETE /api/operations/recycle-bin/:id
// @access  Private (Admin only)
exports.permanentlyDeleteActivity = async (req, res, next) => {
  try {
    const { id } = req.params;

    await db.query('DELETE FROM deleted_activities WHERE id = ?', [id]);

    res.json({ success: true, message: 'Activity permanently deleted' });
  } catch (error) {
    next(error);
  }
};

// @desc    Manually trigger status updates
// @route   POST /api/operations/update-statuses
// @access  Private (Admin, Amaliyat)
exports.updateStatuses = async (req, res, next) => {
  try {
    const { updateActivityStatuses } = require('../utils/statusUpdater');
    const result = await updateActivityStatuses();
    
    res.json({
      success: true,
      message: 'Activity statuses updated successfully',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all tasks by responsible people
// @route   GET /api/operations/responsible-tasks
// @access  Private (Admin, Amaliyat)
exports.getResponsibleTasks = async (req, res, next) => {
  try {
    const { responsible_id, task_date, activity_type } = req.query;
    
    console.log('Filter params:', { responsible_id, task_date, activity_type });

    // Build base query - comprehensive data for responsible tasks
    let query = `
      SELECT 
        'flight' as task_type,
        f.id as task_id,
        f.group_id,
        g.order_number,
        g.group_code,
        g.group_name,
        g.nationality,
        g.leader_name,
        g.leader_phone,
        f.flight_date as task_date,
        f.flight_number,
        f.airline_name,
        f.from_airport,
        f.to_airport,
        f.etd,
        f.eta,
        f.flight_type,
        f.remark as activity_remark,
        f.responsible_id,
        CONCAT(r.first_name, ' ', r.last_name) as responsible_name,
        r.phone_number as responsible_phone,
        NULL as hotel_makkah,
        NULL as hotel_madinah,
        NULL as transport_company,
        NULL as vehicle_type,
        NULL as driver_name,
        NULL as driver_phone,
        NULL as vehicle_matricule,
        NULL as transport_time,
        f.status,
        f.created_at,
        f.updated_at
      FROM flights f
      LEFT JOIN responsible r ON f.responsible_id = r.id
      LEFT JOIN groups g ON f.group_id = g.id
      WHERE f.responsible_id IS NOT NULL
      
      UNION ALL
      
      SELECT 
        'accommodation' as task_type,
        h.id as task_id,
        h.group_id,
        g.order_number,
        g.group_code,
        g.group_name,
        g.nationality,
        g.leader_name,
        g.leader_phone,
        h.check_in as task_date,
        NULL as flight_number,
        NULL as airline_name,
        NULL as from_airport,
        NULL as to_airport,
        NULL as etd,
        NULL as eta,
        NULL as flight_type,
        NULL as activity_remark,
        h.responsible_id,
        CONCAT(r.first_name, ' ', r.last_name) as responsible_name,
        r.phone_number as responsible_phone,
        CASE WHEN h.city = 'Makkah' THEN h.hotel_name ELSE NULL END as hotel_makkah,
        CASE WHEN h.city = 'Madinah' THEN h.hotel_name ELSE NULL END as hotel_madinah,
        NULL as transport_company,
        NULL as vehicle_type,
        NULL as driver_name,
        NULL as driver_phone,
        NULL as vehicle_matricule,
        NULL as transport_time,
        h.checkin_status as status,
        h.created_at,
        h.updated_at
      FROM hotels h
      LEFT JOIN responsible r ON h.responsible_id = r.id
      LEFT JOIN groups g ON h.group_id = g.id
      WHERE h.responsible_id IS NOT NULL
      
      UNION ALL
      
      SELECT 
        'transportation' as task_type,
        t.id as task_id,
        t.group_id,
        g.order_number,
        g.group_code,
        g.group_name,
        g.nationality,
        g.leader_name,
        g.leader_phone,
        t.transport_date as task_date,
        NULL as flight_number,
        NULL as airline_name,
        t.from_location as from_airport,
        t.to_location as to_airport,
        NULL as etd,
        NULL as eta,
        NULL as flight_type,
        t.remark as activity_remark,
        t.responsible_id,
        CONCAT(r.first_name, ' ', r.last_name) as responsible_name,
        r.phone_number as responsible_phone,
        NULL as hotel_makkah,
        NULL as hotel_madinah,
        tc.company_name as transport_company,
        t.vehicle_type,
        t.driver_name,
        t.driver_phone,
        t.vehicle_matricule,
        t.transport_time,
        t.status,
        t.created_at,
        t.updated_at
      FROM transportation t
      LEFT JOIN responsible r ON t.responsible_id = r.id
      LEFT JOIN groups g ON t.group_id = g.id
      LEFT JOIN transport_companies tc ON g.transport_company_id = tc.id
      WHERE t.responsible_id IS NOT NULL
      
      UNION ALL
      
      SELECT 
        'umrah_activity' as task_type,
        u.id as task_id,
        u.group_id,
        g.order_number,
        g.group_code,
        g.group_name,
        g.nationality,
        g.leader_name,
        g.leader_phone,
        u.activity_date as task_date,
        NULL as flight_number,
        NULL as airline_name,
        NULL as from_airport,
        NULL as to_airport,
        NULL as etd,
        NULL as eta,
        NULL as flight_type,
        u.remarks as activity_remark,
        u.responsible_id,
        CONCAT(r.first_name, ' ', r.last_name) as responsible_name,
        r.phone_number as responsible_phone,
        NULL as hotel_makkah,
        NULL as hotel_madinah,
        NULL as transport_company,
        NULL as vehicle_type,
        NULL as driver_name,
        NULL as driver_phone,
        NULL as vehicle_matricule,
        NULL as transport_time,
        u.status,
        u.created_at,
        u.updated_at
      FROM umrah_activities u
      LEFT JOIN responsible r ON u.responsible_id = r.id
      LEFT JOIN groups g ON u.group_id = g.id
      WHERE u.responsible_id IS NOT NULL
      
      ORDER BY task_date DESC, created_at DESC
    `;

    const params = [];
    
    // Apply filters
    if (responsible_id) {
      query = query.replace(/WHERE f\.responsible_id IS NOT NULL/g, 'WHERE f.responsible_id = ?');
      query = query.replace(/WHERE a\.responsible_id IS NOT NULL/g, 'WHERE a.responsible_id = ?');
      query = query.replace(/WHERE t\.responsible_id IS NOT NULL/g, 'WHERE t.responsible_id = ?');
      query = query.replace(/WHERE u\.responsible_id IS NOT NULL/g, 'WHERE u.responsible_id = ?');
      params.push(responsible_id, responsible_id, responsible_id, responsible_id);
    }

    const [tasks] = await db.query(query, params);

    // Apply additional filters in JavaScript (easier than complex SQL)
    let filteredTasks = tasks;
    
    if (task_date) {
      // Normalize filter date to YYYY-MM-DD format
      const filterDate = task_date.split('T')[0]; // Handle if already ISO format
      console.log('Filtering by date:', filterDate);
      
      filteredTasks = filteredTasks.filter(task => {
        if (!task.task_date) return false;
        
        // Normalize task date to YYYY-MM-DD format
        let taskDateStr;
        if (typeof task.task_date === 'string') {
          taskDateStr = task.task_date.split('T')[0];
        } else {
          // If it's a Date object, convert to YYYY-MM-DD in UTC
          const d = new Date(task.task_date);
          taskDateStr = d.getFullYear() + '-' + 
                        String(d.getMonth() + 1).padStart(2, '0') + '-' + 
                        String(d.getDate()).padStart(2, '0');
        }
        
        const matches = taskDateStr === filterDate;
        if (matches) {
          console.log('Match found:', { taskDateStr, filterDate, task_detail: task.task_detail });
        }
        
        return matches;
      });
      
      console.log('Filtered tasks count:', filteredTasks.length);
    }
    
    if (activity_type) {
      filteredTasks = filteredTasks.filter(task => task.task_type === activity_type);
    }

    // Get summary statistics
    const responsibleStats = {};
    filteredTasks.forEach(task => {
      if (!responsibleStats[task.responsible_id]) {
        responsibleStats[task.responsible_id] = {
          responsible_id: task.responsible_id,
          responsible_name: task.responsible_name,
          responsible_phone: task.responsible_phone,
          total_tasks: 0,
          by_type: {},
          by_status: {}
        };
      }
      
      const stats = responsibleStats[task.responsible_id];
      stats.total_tasks++;
      stats.by_type[task.task_type] = (stats.by_type[task.task_type] || 0) + 1;
      stats.by_status[task.status] = (stats.by_status[task.status] || 0) + 1;
    });

    res.json({
      success: true,
      data: {
        tasks: filteredTasks,
        statistics: Object.values(responsibleStats),
        total_count: filteredTasks.length
      }
    });
  } catch (error) {
    console.error('Error fetching responsible tasks:', error);
    next(error);
  }
};
