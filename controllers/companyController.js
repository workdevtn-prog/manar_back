const db = require('../config/database');

// ============== HOTELS ==============

// @desc    Get all hotels
// @route   GET /api/company/hotels
// @access  Private
exports.getAllHotels = async (req, res, next) => {
  try {
    const [hotels] = await db.query(
      'SELECT * FROM hotel_list ORDER BY city, hotel_name'
    );

    res.json({
      success: true,
      data: hotels
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get hotel by ID
// @route   GET /api/company/hotels/:id
// @access  Private
exports.getHotelById = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const [hotels] = await db.query(
      'SELECT * FROM hotel_list WHERE id = ?',
      [id]
    );

    if (hotels.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Hotel not found'
      });
    }

    res.json({
      success: true,
      data: hotels[0]
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new hotel
// @route   POST /api/company/hotels
// @access  Private (Admin only)
exports.createHotel = async (req, res, next) => {
  try {
    const { hotel_name, city, distance_from_haram, distance_from_rawdha, stars } = req.body;

    if (!hotel_name || !city || !stars) {
      return res.status(400).json({
        success: false,
        message: 'Please provide hotel name, city, and stars'
      });
    }

    // Validate city-specific distance
    if (city === 'Makkah' && !distance_from_haram) {
      return res.status(400).json({
        success: false,
        message: 'Distance from Haram is required for Makkah hotels'
      });
    }

    if (city === 'Madinah' && !distance_from_rawdha) {
      return res.status(400).json({
        success: false,
        message: 'Distance from Rawdha is required for Madinah hotels'
      });
    }

    const [result] = await db.query(
      `INSERT INTO hotel_list (hotel_name, city, distance_from_haram, distance_from_rawdha, stars)
       VALUES (?, ?, ?, ?, ?)`,
      [hotel_name, city, city === 'Makkah' ? distance_from_haram : null, city === 'Madinah' ? distance_from_rawdha : null, stars]
    );

    res.status(201).json({
      success: true,
      message: 'Hotel created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update hotel
// @route   PUT /api/company/hotels/:id
// @access  Private (Admin only)
exports.updateHotel = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { hotel_name, city, distance_from_haram, distance_from_rawdha, stars } = req.body;

    const [hotels] = await db.query('SELECT * FROM hotel_list WHERE id = ?', [id]);
    
    if (hotels.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Hotel not found'
      });
    }

    await db.query(
      `UPDATE hotel_list SET 
        hotel_name = ?, 
        city = ?, 
        distance_from_haram = ?, 
        distance_from_rawdha = ?, 
        stars = ?
       WHERE id = ?`,
      [hotel_name, city, city === 'Makkah' ? distance_from_haram : null, city === 'Madinah' ? distance_from_rawdha : null, stars, id]
    );

    res.json({
      success: true,
      message: 'Hotel updated successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete hotel
// @route   DELETE /api/company/hotels/:id
// @access  Private (Admin only)
exports.deleteHotel = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [result] = await db.query('DELETE FROM hotel_list WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Hotel not found'
      });
    }

    res.json({
      success: true,
      message: 'Hotel deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// ============== TRANSPORT COMPANIES ==============

// @desc    Get all transport companies with vehicles
// @route   GET /api/company/transport
// @access  Private
exports.getAllTransportCompanies = async (req, res, next) => {
  try {
    const [companies] = await db.query(
      'SELECT * FROM transport_companies ORDER BY company_name'
    );

    // Get vehicles for each company from company_vehicle_types with vehicle names
    for (let company of companies) {
      const [vehicles] = await db.query(
        `SELECT cvt.*, vt.vehicle_name 
         FROM company_vehicle_types cvt
         JOIN vehicle_types vt ON cvt.vehicle_type_id = vt.id
         WHERE cvt.company_id = ?`,
        [company.id]
      );
      company.vehicles = vehicles;
    }

    res.json({
      success: true,
      data: companies
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get transport company by ID
// @route   GET /api/company/transport/:id
// @access  Private
exports.getTransportCompanyById = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const [companies] = await db.query(
      'SELECT * FROM transport_companies WHERE id = ?',
      [id]
    );

    if (companies.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Transport company not found'
      });
    }

    const [vehicles] = await db.query(
      `SELECT cvt.*, vt.vehicle_name 
       FROM company_vehicle_types cvt
       JOIN vehicle_types vt ON cvt.vehicle_type_id = vt.id
       WHERE cvt.company_id = ?`,
      [id]
    );

    const company = companies[0];
    company.vehicles = vehicles;

    res.json({
      success: true,
      data: company
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new transport company
// @route   POST /api/company/transport
// @access  Private (Admin only)
exports.createTransportCompany = async (req, res, next) => {
  const connection = await db.getConnection();
  
  try {
    const { company_name, vehicles } = req.body;

    console.log('🚗 [CREATE COMPANY] Request body:', JSON.stringify(req.body, null, 2));

    if (!company_name) {
      return res.status(400).json({
        success: false,
        message: 'Company name is required'
      });
    }

    await connection.beginTransaction();

    // Generate company code (e.g., TC001, TC002, etc.)
    const [lastCompany] = await connection.query(
      'SELECT company_code FROM transport_companies ORDER BY id DESC LIMIT 1'
    );

    let newCode = 'TC001';
    if (lastCompany.length > 0) {
      const lastCode = lastCompany[0].company_code;
      const codeNumber = parseInt(lastCode.substring(2)) + 1;
      newCode = 'TC' + codeNumber.toString().padStart(3, '0');
    }

    // Create company
    const [result] = await connection.query(
      'INSERT INTO transport_companies (company_name, company_code) VALUES (?, ?)',
      [company_name, newCode]
    );

    const companyId = result.insertId;
    console.log('✅ [CREATE COMPANY] Company created with ID:', companyId);

    // Add vehicles if provided
    if (vehicles && Array.isArray(vehicles) && vehicles.length > 0) {
      console.log(`🚙 [CREATE COMPANY] Adding ${vehicles.length} vehicles...`);
      
      for (let vehicle of vehicles) {
        const vehicleTypeId = vehicle.vehicle_type_id;
        
        if (!vehicleTypeId) {
          throw new Error('Vehicle type ID is required for each vehicle');
        }
        
        if (!vehicle.number_of_seats) {
          throw new Error(`Number of seats is required for vehicle type ID: ${vehicleTypeId}`);
        }
        
        console.log(`  ➕ Adding vehicle: type_id=${vehicleTypeId}, seats: ${vehicle.number_of_seats}, available: ${vehicle.vehicles_available || 1}`);
        
        // Insert into company_vehicle_types (correct table with FK to vehicle_types)
        await connection.query(
          `INSERT INTO company_vehicle_types (company_id, vehicle_type_id, number_of_seats, vehicles_available)
           VALUES (?, ?, ?, ?)`,
          [companyId, vehicleTypeId, vehicle.number_of_seats, vehicle.vehicles_available || 1]
        );
      }
      console.log('✅ [CREATE COMPANY] All vehicles added successfully');
    } else {
      console.log('⚠️ [CREATE COMPANY] No vehicles provided or vehicles array is empty');
    }

    await connection.commit();

    res.status(201).json({
      success: true,
      message: 'Transport company created successfully',
      data: { id: companyId, company_code: newCode }
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

// @desc    Update transport company
// @route   PUT /api/company/transport/:id
// @access  Private (Admin only)
exports.updateTransportCompany = async (req, res, next) => {
  const connection = await db.getConnection();
  
  try {
    const { id } = req.params;
    const { company_name, vehicles } = req.body;

    const [companies] = await connection.query(
      'SELECT * FROM transport_companies WHERE id = ?',
      [id]
    );
    
    if (companies.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Transport company not found'
      });
    }

    await connection.beginTransaction();

    // Update company name
    if (company_name) {
      await connection.query(
        'UPDATE transport_companies SET company_name = ? WHERE id = ?',
        [company_name, id]
      );
    }

    // Update vehicles if provided
    if (vehicles && Array.isArray(vehicles)) {
      // Delete existing vehicles
      await connection.query('DELETE FROM company_vehicle_types WHERE company_id = ?', [id]);

      // Add new vehicles
      for (let vehicle of vehicles) {
        if (vehicle.vehicle_type_id && vehicle.number_of_seats) {
          await connection.query(
            `INSERT INTO company_vehicle_types (company_id, vehicle_type_id, number_of_seats, vehicles_available)
             VALUES (?, ?, ?, ?)`,
            [id, vehicle.vehicle_type_id, vehicle.number_of_seats, vehicle.vehicles_available || 1]
          );
        }
      }
    }

    await connection.commit();

    res.json({
      success: true,
      message: 'Transport company updated successfully'
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

// @desc    Delete transport company
// @route   DELETE /api/company/transport/:id
// @access  Private (Admin only)
exports.deleteTransportCompany = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [result] = await db.query('DELETE FROM transport_companies WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Transport company not found'
      });
    }

    res.json({
      success: true,
      message: 'Transport company deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get hotels by city
// @route   GET /api/company/hotels/city/:city
// @access  Private
exports.getHotelsByCity = async (req, res, next) => {
  try {
    const { city } = req.params;

    const [hotels] = await db.query(
      'SELECT id, hotel_name as name, city, stars, distance_from_haram, distance_from_rawdha FROM hotel_list WHERE city = ? ORDER BY hotel_name',
      [city]
    );

    res.json({
      success: true,
      data: hotels
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get vehicles by company ID
// @route   GET /api/company/transport/:id/vehicles
// @access  Private
exports.getVehiclesByCompany = async (req, res, next) => {
  try {
    const { id } = req.params;
    console.log('🚗 [BACKEND] Getting vehicles for company ID:', id);

    // Use company_vehicle_types with JOIN to vehicle_types
    const [vehicles] = await db.query(
      `SELECT cvt.id, cvt.company_id, vt.vehicle_name as vehicle_type, 
              cvt.number_of_seats, cvt.vehicles_available, cvt.vehicle_type_id
       FROM company_vehicle_types cvt
       JOIN vehicle_types vt ON cvt.vehicle_type_id = vt.id
       WHERE cvt.company_id = ?
       ORDER BY vt.vehicle_name`,
      [id]
    );

    console.log('🚗 [BACKEND] Query result:', vehicles);
    console.log('🚗 [BACKEND] Vehicles count:', vehicles.length);

    res.json({
      success: true,
      data: vehicles
    });
  } catch (error) {
    console.error('🚗 [BACKEND] Error fetching vehicles:', error);
    next(error);
  }
};

// ============== VEHICLE TYPES ==============

// @desc    Get all vehicle types
// @route   GET /api/company/vehicle-types
// @access  Private
exports.getAllVehicleTypes = async (req, res, next) => {
  try {
    const [vehicleTypes] = await db.query(
      'SELECT * FROM vehicle_types ORDER BY vehicle_name'
    );

    res.json({
      success: true,
      data: vehicleTypes
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new vehicle type
// @route   POST /api/company/vehicle-types
// @access  Private (Admin only)
exports.createVehicleType = async (req, res, next) => {
  try {
    const { vehicle_name } = req.body;

    if (!vehicle_name) {
      return res.status(400).json({
        success: false,
        message: 'Vehicle name is required'
      });
    }

    const [result] = await db.query(
      'INSERT INTO vehicle_types (vehicle_name) VALUES (?)',
      [vehicle_name]
    );

    res.status(201).json({
      success: true,
      message: 'Vehicle type created successfully',
      data: { id: result.insertId, vehicle_name }
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({
        success: false,
        message: 'Vehicle type already exists'
      });
    }
    next(error);
  }
};

// @desc    Update vehicle type
// @route   PUT /api/company/vehicle-types/:id
// @access  Private (Admin only)
exports.updateVehicleType = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { vehicle_name } = req.body;

    if (!vehicle_name) {
      return res.status(400).json({
        success: false,
        message: 'Vehicle name is required'
      });
    }

    const [result] = await db.query(
      'UPDATE vehicle_types SET vehicle_name = ? WHERE id = ?',
      [vehicle_name, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle type not found'
      });
    }

    res.json({
      success: true,
      message: 'Vehicle type updated successfully'
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({
        success: false,
        message: 'Vehicle type already exists'
      });
    }
    next(error);
  }
};

// @desc    Delete vehicle type
// @route   DELETE /api/company/vehicle-types/:id
// @access  Private (Admin only)
exports.deleteVehicleType = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [result] = await db.query('DELETE FROM vehicle_types WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle type not found'
      });
    }

    res.json({
      success: true,
      message: 'Vehicle type deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get vehicles for a company by company ID (using new system)
// @route   GET /api/company/transport/:id/vehicle-types
// @access  Private
exports.getCompanyVehicleTypes = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [vehicles] = await db.query(
      `SELECT cvt.id, cvt.company_id, vt.id as vehicle_type_id, vt.vehicle_name, 
              cvt.number_of_seats, cvt.vehicles_available
       FROM company_vehicle_types cvt
       INNER JOIN vehicle_types vt ON cvt.vehicle_type_id = vt.id
       WHERE cvt.company_id = ?
       ORDER BY vt.vehicle_name`,
      [id]
    );

    res.json({
      success: true,
      data: vehicles
    });
  } catch (error) {
    next(error);
  }
};
