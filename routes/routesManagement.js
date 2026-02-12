const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { protect, authorize } = require('../middleware/auth');

// Get all predefined routes
router.get('/', protect, async (req, res) => {
  try {
    const [routes] = await db.query(`
      SELECT * FROM predefined_routes 
      WHERE is_active = 1 
      ORDER BY route_name ASC
    `);
    
    res.json({
      success: true,
      data: routes
    });
  } catch (error) {
    console.error('Error fetching routes:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch routes'
    });
  }
});

// Get routes by type
router.get('/by-type/:type', protect, async (req, res) => {
  try {
    const { type } = req.params;
    const [routes] = await db.query(`
      SELECT * FROM predefined_routes 
      WHERE route_type = ? AND is_active = 1 
      ORDER BY route_name ASC
    `, [type]);
    
    res.json({
      success: true,
      data: routes
    });
  } catch (error) {
    console.error('Error fetching routes by type:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch routes'
    });
  }
});

// Create new route
router.post('/', protect, authorize('admin'), async (req, res) => {
  try {
    const { route_name, route_name_ar, from_location, to_location, route_type } = req.body;
    
    if (!route_name || !from_location || !to_location) {
      return res.status(400).json({
        success: false,
        message: 'Route name, from and to locations are required'
      });
    }
    
    const [result] = await db.query(`
      INSERT INTO predefined_routes 
      (route_name, route_name_ar, from_location, to_location, route_type)
      VALUES (?, ?, ?, ?, ?)
    `, [route_name, route_name_ar || null, from_location, to_location, route_type || 'general']);
    
    res.status(201).json({
      success: true,
      message: 'Route created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Error creating route:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create route'
    });
  }
});

// Update route
router.put('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const { route_name, route_name_ar, from_location, to_location, route_type, is_active } = req.body;
    
    await db.query(`
      UPDATE predefined_routes 
      SET route_name = ?,
          route_name_ar = ?,
          from_location = ?,
          to_location = ?,
          route_type = ?,
          is_active = ?
      WHERE id = ?
    `, [route_name, route_name_ar || null, from_location, to_location, route_type || 'general', is_active !== undefined ? is_active : 1, id]);
    
    res.json({
      success: true,
      message: 'Route updated successfully'
    });
  } catch (error) {
    console.error('Error updating route:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update route'
    });
  }
});

// Delete route (soft delete)
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    
    await db.query(`
      UPDATE predefined_routes 
      SET is_active = 0 
      WHERE id = ?
    `, [id]);
    
    res.json({
      success: true,
      message: 'Route deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting route:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete route'
    });
  }
});

module.exports = router;
