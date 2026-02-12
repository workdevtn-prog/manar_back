const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { protect, authorize } = require('../middleware/auth');

// Get all vehicle types
router.get('/', protect, async (req, res) => {
  try {
    const [types] = await db.query(`
      SELECT * FROM vehicle_types 
      WHERE is_active = 1 
      ORDER BY type_name ASC
    `);
    
    res.json({
      success: true,
      data: types
    });
  } catch (error) {
    console.error('Error fetching vehicle types:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch vehicle types'
    });
  }
});

// Create vehicle type
router.post('/', protect, authorize('admin'), async (req, res) => {
  try {
    const { type_name, type_name_ar, capacity } = req.body;
    
    if (!type_name) {
      return res.status(400).json({
        success: false,
        message: 'Vehicle type name is required'
      });
    }
    
    const [result] = await db.query(`
      INSERT INTO vehicle_types 
      (type_name, type_name_ar, capacity)
      VALUES (?, ?, ?)
    `, [type_name, type_name_ar || null, capacity || null]);
    
    res.status(201).json({
      success: true,
      message: 'Vehicle type created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Error creating vehicle type:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create vehicle type'
    });
  }
});

// Update vehicle type
router.put('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const { type_name, type_name_ar, capacity, is_active } = req.body;
    
    await db.query(`
      UPDATE vehicle_types 
      SET type_name = ?,
          type_name_ar = ?,
          capacity = ?,
          is_active = ?
      WHERE id = ?
    `, [type_name, type_name_ar || null, capacity || null, is_active !== undefined ? is_active : 1, id]);
    
    res.json({
      success: true,
      message: 'Vehicle type updated successfully'
    });
  } catch (error) {
    console.error('Error updating vehicle type:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update vehicle type'
    });
  }
});

// Delete vehicle type (soft delete)
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    
    await db.query(`
      UPDATE vehicle_types 
      SET is_active = 0 
      WHERE id = ?
    `, [id]);
    
    res.json({
      success: true,
      message: 'Vehicle type deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting vehicle type:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete vehicle type'
    });
  }
});

module.exports = router;
