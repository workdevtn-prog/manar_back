const db = require('../config/database');

// @desc    Create new group
// @route   POST /api/groups
// @access  Private (Wakil, Admin)
exports.createGroup = async (req, res, next) => {
  const connection = await db.getConnection();
  
  try {
    await connection.beginTransaction();

    let {
      group_code, group_name, agent_name, agent_code, nationality,
      service_mode, male_adult, female_adult, male_child, female_child,
      male_infant, female_infant, umrah_visa, tourist_visa,
      leader_name, leader_phone, flights, hotels, transportation, umrah_activities,
      default_vehicle_type
    } = req.body;

    // Parse JSON strings if needed
    if (typeof flights === 'string') flights = JSON.parse(flights);
    if (typeof hotels === 'string') hotels = JSON.parse(hotels);
    if (typeof transportation === 'string') transportation = JSON.parse(transportation);
    if (typeof umrah_activities === 'string') umrah_activities = JSON.parse(umrah_activities);

    // Process uploaded files
    const uploadedFiles = {};
    if (req.files && req.files.length > 0) {
      req.files.forEach(file => {
        const relativePath = file.path.replace(/\\/g, '/').split('backend/')[1];
        uploadedFiles[file.fieldname] = '/' + relativePath;
      });
    }

    // Auto-fill agent info from user's agency if not provided
    if (!agent_name || !agent_code || !nationality) {
      const [userAgency] = await connection.query(`
        SELECT a.agency_name, a.agency_code, a.nationality, u.agent_code as user_agent_code
        FROM users u
        LEFT JOIN agencies a ON u.agency_id = a.id
        WHERE u.id = ?
      `, [req.user.id]);

      if (userAgency.length > 0) {
        agent_name = agent_name || userAgency[0].agency_name;
        agent_code = agent_code || userAgency[0].user_agent_code || userAgency[0].agency_code;
        nationality = nationality || userAgency[0].nationality || 'India';
      }
    }

    // Get next order number (auto-increment, never reuses deleted numbers)
    await connection.query('UPDATE order_number_sequence SET next_order_number = next_order_number + 1 WHERE id = 1');
    const [orderResult] = await connection.query('SELECT next_order_number - 1 as order_number FROM order_number_sequence WHERE id = 1');
    const orderNumber = orderResult[0].order_number;

    // Insert group
    const [groupResult] = await connection.query(
      `INSERT INTO groups (
        group_code, group_name, agent_name, agent_code, nationality, service_mode,
        male_adult, female_adult, male_child, female_child, male_infant, female_infant,
        umrah_visa, tourist_visa, leader_name, leader_phone, wakil_id, status, default_vehicle_type, order_number
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?)`,
      [
        group_code, group_name, agent_name, agent_code, nationality, service_mode,
        male_adult || 0, female_adult || 0, male_child || 0, female_child || 0,
        male_infant || 0, female_infant || 0, umrah_visa || false, tourist_visa || false,
        leader_name, leader_phone, req.user.id, default_vehicle_type || 'Bus', orderNumber
      ]
    );

    const groupId = groupResult.insertId;

    // Insert flights
    if (flights && flights.length > 0) {
      for (let i = 0; i < flights.length; i++) {
        const flight = flights[i];
        const flightTicketPath = uploadedFiles[`flight_ticket_${i}`] || flight.flight_ticket_file || null;
        
        await connection.query(
          `INSERT INTO flights (group_id, flight_date, flight_number, from_airport, to_airport, etd, eta, airline_name, flight_type, flight_ticket_file, remark)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [groupId, flight.flight_date, flight.flight_number, flight.from_airport, flight.to_airport, 
           flight.etd, flight.eta, flight.airline_name, flight.flight_type, flightTicketPath, flight.remark]
        );
      }
    }

    // Insert hotels
    if (hotels && hotels.length > 0) {
      for (const hotel of hotels) {
        await connection.query(
          `INSERT INTO hotels (group_id, city, hotel_name, check_in, check_out, duration, room_type, meal_plan)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [groupId, hotel.city, hotel.hotel_name, hotel.check_in, hotel.check_out, 
           hotel.duration, hotel.room_type, hotel.meal_plan]
        );
      }
    }

    // Insert transportation
    if (transportation && transportation.length > 0) {
      for (let i = 0; i < transportation.length; i++) {
        const transport = transportation[i];
        const trainTicketPath = uploadedFiles[`train_ticket_${i}`] || transport.train_ticket_file || null;
        
        await connection.query(
          `INSERT INTO transportation (group_id, transport_date, transport_time, from_location, to_location, vehicle_type, remark, order_number, person_cost, price_to_sell, transport_company_id, train_ticket_file)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [groupId, transport.transport_date, transport.transport_time, transport.from_location, 
           transport.to_location, transport.vehicle_type, transport.remark, transport.order_number,
           transport.person_cost, transport.price_to_sell, transport.transport_company_id || null, trainTicketPath]
        );
      }
    }

    // Insert Umrah activities
    if (umrah_activities && umrah_activities.length > 0) {
      for (const activity of umrah_activities) {
        await connection.query(
          `INSERT INTO umrah_activities (group_id, activity_type, gender, number_of_people, activity_date, remarks)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [groupId, activity.activity_type, activity.gender, activity.number_of_people, 
           activity.activity_date, activity.remarks]
        );
      }
    }

    await connection.commit();

    res.status(201).json({
      success: true,
      message: 'Group created successfully',
      data: { group_id: groupId, group_code, order_number: orderNumber }
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

// @desc    Get all groups based on role
// @route   GET /api/groups
// @access  Private
exports.getAllGroups = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT g.*, 
             u1.full_name as wakil_name,
             u1.is_vip as wakil_is_vip,
             u2.full_name as checker_name,
             u3.full_name as amaliyat_name,
             CASE 
               WHEN EXISTS (
                 SELECT 1 
                 FROM status_history sh 
                 WHERE sh.group_id = g.id 
                 AND sh.comment LIKE '%[REOPENED BY AMALIYAT]%' 
                 AND g.status = 'pending_check'
                 ORDER BY sh.created_at DESC 
                 LIMIT 1
               ) THEN 1 
               ELSE 0 
             END as is_reopened
      FROM groups g
      LEFT JOIN users u1 ON g.wakil_id = u1.id
      LEFT JOIN users u2 ON g.checker_id = u2.id
      LEFT JOIN users u3 ON g.amaliyat_id = u3.id
      WHERE 1=1
    `;
    const params = [];

    // Role-based filtering
    if (req.user.role === 'wakil') {
      query += ' AND g.wakil_id = ?';
      params.push(req.user.id);
    } else if (req.user.role === 'checker') {
      query += ' AND g.status IN ("pending_check", "approved", "checked", "rejected")';
    } else if (req.user.role === 'amaliyat') {
      // Amaliyat sees: groups approved by checker (checked_at NOT NULL) OR already approved/in_operation/completed
      query += ' AND (g.status = "pending_check" AND g.checked_at IS NOT NULL OR g.status IN ("approved", "in_operation", "completed"))';
    }

    // Status filter
    if (status) {
      query += ' AND g.status = ?';
      params.push(status);
    }

    query += ' ORDER BY g.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const [groups] = await db.query(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM groups WHERE 1=1';
    const countParams = [];

    if (req.user.role === 'wakil') {
      countQuery += ' AND wakil_id = ?';
      countParams.push(req.user.id);
    } else if (req.user.role === 'checker') {
      countQuery += ' AND status IN ("pending_check", "approved", "checked", "rejected")';
    } else if (req.user.role === 'amaliyat') {
      countQuery += ' AND (status = "pending_check" AND checked_at IS NOT NULL OR status IN ("approved", "in_operation", "completed"))';
    }

    if (status) {
      countQuery += ' AND status = ?';
      countParams.push(status);
    }

    const [countResult] = await db.query(countQuery, countParams);

    res.json({
      success: true,
      data: groups,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult[0].total
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single group by ID with all details
// @route   GET /api/groups/:id
// @access  Private
exports.getGroupById = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Get group details with transport company
    const [groups] = await db.query(
      `SELECT g.*, 
              u1.full_name as wakil_name, u1.email as wakil_email, u1.is_vip as wakil_is_vip,
              u2.full_name as checker_name, u2.email as checker_email,
              u3.full_name as amaliyat_name, u3.email as amaliyat_email,
              tc.id as company_id, tc.company_name
       FROM groups g
       LEFT JOIN users u1 ON g.wakil_id = u1.id
       LEFT JOIN users u2 ON g.checker_id = u2.id
       LEFT JOIN users u3 ON g.amaliyat_id = u3.id
       LEFT JOIN transport_companies tc ON g.transport_company_id = tc.id
       WHERE g.id = ?`,
      [id]
    );

    if (groups.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Check authorization
    if (req.user.role === 'wakil' && groups[0].wakil_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this group'
      });
    }

    // Get flights
    const [flights] = await db.query(
      'SELECT * FROM flights WHERE group_id = ? ORDER BY flight_date, etd',
      [id]
    );

    // Get hotels
    const [hotels] = await db.query(
      'SELECT * FROM hotels WHERE group_id = ? ORDER BY check_in',
      [id]
    );

    // Get transportation
    const [transportation] = await db.query(
      'SELECT * FROM transportation WHERE group_id = ? ORDER BY transport_date, transport_time',
      [id]
    );

    // Get transport company info from group
    let transportCompanyInfo = null;
    if (groups[0].company_id) {
      transportCompanyInfo = {
        id: groups[0].company_id,
        name: groups[0].company_name
      };
    }

    // Get umrah activities
    const [umrah_activities] = await db.query(
      'SELECT * FROM umrah_activities WHERE group_id = ? ORDER BY activity_date',
      [id]
    );

    // Get remarks
    const [remarks] = await db.query(
      `SELECT r.*, u.full_name as user_name, u.role as user_role
       FROM remarks r
       JOIN users u ON r.user_id = u.id
       WHERE r.group_id = ?
       ORDER BY r.created_at DESC`,
      [id]
    );

    // Get status history
    const [history] = await db.query(
      `SELECT h.*, u.full_name as changed_by_name
       FROM status_history h
       JOIN users u ON h.changed_by = u.id
       WHERE h.group_id = ?
       ORDER BY h.created_at DESC`,
      [id]
    );

    res.json({
      success: true,
      data: {
        group: groups[0],
        transport_company: transportCompanyInfo,
        flights,
        hotels,
        transportation,
        umrah_activities,
        remarks,
        history
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update group
// @route   PUT /api/groups/:id
// @access  Private (Wakil for own groups, Checker can update all, Admin)
exports.updateGroup = async (req, res, next) => {
  const connection = await db.getConnection();
  
  try {
    const { id } = req.params;

    // Check if group exists and authorization
    const [groups] = await connection.query('SELECT * FROM groups WHERE id = ?', [id]);

    if (groups.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Authorization check
    if (req.user.role === 'wakil' && groups[0].wakil_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this group'
      });
    }

    await connection.beginTransaction();

    const {
      group_name, agent_name, agent_code, nationality, service_mode,
      male_adult, female_adult, male_child, female_child, male_infant, female_infant,
      umrah_visa, tourist_visa, leader_name, leader_phone,
      flights, hotels, transportation, umrah_activities,
      transport_company, transport_company_id
    } = req.body;

    // Parse JSON strings if needed
    let parsedFlights = flights;
    let parsedHotels = hotels;
    let parsedTransportation = transportation;
    let parsedUmrahActivities = umrah_activities;
    
    if (typeof flights === 'string') parsedFlights = JSON.parse(flights);
    if (typeof hotels === 'string') parsedHotels = JSON.parse(hotels);
    if (typeof transportation === 'string') parsedTransportation = JSON.parse(transportation);
    if (typeof umrah_activities === 'string') parsedUmrahActivities = JSON.parse(umrah_activities);

    // Process uploaded files
    const uploadedFiles = {};
    if (req.files && req.files.length > 0) {
      req.files.forEach(file => {
        const relativePath = file.path.replace(/\\/g, '/').split('backend/')[1];
        uploadedFiles[file.fieldname] = '/' + relativePath;
      });
    }

    // Update group basic info
    await connection.query(
      `UPDATE groups SET
        group_name = COALESCE(?, group_name),
        agent_name = COALESCE(?, agent_name),
        agent_code = COALESCE(?, agent_code),
        nationality = COALESCE(?, nationality),
        service_mode = COALESCE(?, service_mode),
        male_adult = COALESCE(?, male_adult),
        female_adult = COALESCE(?, female_adult),
        male_child = COALESCE(?, male_child),
        female_child = COALESCE(?, female_child),
        male_infant = COALESCE(?, male_infant),
        female_infant = COALESCE(?, female_infant),
        umrah_visa = COALESCE(?, umrah_visa),
        tourist_visa = COALESCE(?, tourist_visa),
        leader_name = COALESCE(?, leader_name),
        leader_phone = COALESCE(?, leader_phone),
        transport_company_id = ?
       WHERE id = ?`,
      [group_name, agent_name, agent_code, nationality, service_mode,
       male_adult, female_adult, male_child, female_child, male_infant, female_infant,
       umrah_visa, tourist_visa, leader_name, leader_phone, transport_company_id || null, id]
    );

    // Update flights if provided
    if (parsedFlights) {
      await connection.query('DELETE FROM flights WHERE group_id = ?', [id]);
      for (let i = 0; i < parsedFlights.length; i++) {
        const flight = parsedFlights[i];
        const flightTicketPath = uploadedFiles[`flight_ticket_${i}`] || flight.flight_ticket_file || null;
        
        await connection.query(
          `INSERT INTO flights (group_id, flight_date, flight_number, from_airport, to_airport, etd, eta, airline_name, flight_type, flight_ticket_file, remark)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [id, flight.flight_date, flight.flight_number, flight.from_airport, flight.to_airport,
           flight.etd, flight.eta, flight.airline_name, flight.flight_type, flightTicketPath, flight.remark]
        );
      }
    }

    // Update hotels if provided
    if (parsedHotels) {
      await connection.query('DELETE FROM hotels WHERE group_id = ?', [id]);
      for (const hotel of parsedHotels) {
        await connection.query(
          `INSERT INTO hotels (group_id, city, hotel_name, check_in, check_out, duration, room_type, meal_plan)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [id, hotel.city, hotel.hotel_name, hotel.check_in, hotel.check_out,
           hotel.duration, hotel.room_type, hotel.meal_plan]
        );
      }
    }

    // Update transportation if provided (checker can add company info)
    if (parsedTransportation) {
      await connection.query('DELETE FROM transportation WHERE group_id = ?', [id]);
      
      for (let i = 0; i < parsedTransportation.length; i++) {
        const transport = parsedTransportation[i];
        const trainTicketPath = uploadedFiles[`train_ticket_${i}`] || transport.train_ticket_file || null;
        // Use individual transport_company_id if provided, otherwise use group's company
        const transportCompanyId = transport.transport_company_id || null;
        
        // Get company name if company ID exists
        let companyName = transport.transport_company || null;
        if (transportCompanyId && !companyName) {
          const [companyData] = await connection.query(
            'SELECT company_name FROM transport_companies WHERE id = ?', [transportCompanyId]
          );
          companyName = companyData[0]?.company_name || null;
        }
        
        await connection.query(
          `INSERT INTO transportation (group_id, transport_date, transport_time, from_location, to_location, 
           transport_company, transport_company_id, vehicle_type, driver_name, driver_phone, remark, order_number, person_cost, price_to_sell, train_ticket_file)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [id, transport.transport_date, transport.transport_time, transport.from_location, transport.to_location,
           companyName, transportCompanyId, transport.vehicle_type, transport.driver_name, transport.driver_phone,
           transport.remark, transport.order_number, transport.person_cost, transport.price_to_sell, trainTicketPath]
        );
      }
    }

    // Update umrah activities if provided
    if (parsedUmrahActivities) {
      await connection.query('DELETE FROM umrah_activities WHERE group_id = ?', [id]);
      for (const activity of parsedUmrahActivities) {
        await connection.query(
          `INSERT INTO umrah_activities (group_id, activity_type, gender, number_of_people, activity_date, remarks)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [id, activity.activity_type, activity.gender, activity.number_of_people,
           activity.activity_date, activity.remarks]
        );
      }
    }

    await connection.commit();

    res.json({
      success: true,
      message: 'Group updated successfully'
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

// @desc    Submit group for checking
// @route   POST /api/groups/:id/submit
// @access  Private (Wakil)
exports.submitGroup = async (req, res, next) => {
  const connection = await db.getConnection();
  
  try {
    const { id } = req.params;

    const [groups] = await connection.query(
      'SELECT * FROM groups WHERE id = ? AND wakil_id = ?',
      [id, req.user.id]
    );

    if (groups.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Group not found or not authorized'
      });
    }

    if (groups[0].status !== 'draft' && groups[0].status !== 'rejected') {
      return res.status(400).json({
        success: false,
        message: 'Group cannot be submitted in current status'
      });
    }

    await connection.beginTransaction();

    // Update status
    await connection.query(
      'UPDATE groups SET status = "pending_check", submitted_at = NOW() WHERE id = ?',
      [id]
    );

    // Add to status history
    await connection.query(
      'INSERT INTO status_history (group_id, old_status, new_status, changed_by) VALUES (?, ?, ?, ?)',
      [id, groups[0].status, 'pending_check', req.user.id]
    );

    await connection.commit();

    res.json({
      success: true,
      message: 'Group submitted for checking successfully'
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

// @desc    Delete group
// @route   DELETE /api/groups/:id
// @access  Private (Wakil for own drafts, Admin)
exports.deleteGroup = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [groups] = await db.query('SELECT * FROM groups WHERE id = ?', [id]);

    if (groups.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Only wakil can delete their own drafts, admin can delete any
    if (req.user.role === 'wakil' && 
        (groups[0].wakil_id !== req.user.id || groups[0].status !== 'draft')) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this group'
      });
    }

    await db.query('DELETE FROM groups WHERE id = ?', [id]);

    res.json({
      success: true,
      message: 'Group deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};
