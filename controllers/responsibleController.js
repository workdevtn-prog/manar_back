const db = require('../config/database');

// Get all responsible people
const getAllResponsible = async (req, res) => {
  try {
    const [responsible] = await db.query(
      'SELECT * FROM responsible WHERE is_active = 1 ORDER BY first_name, last_name'
    );
    res.json({ success: true, data: responsible });
  } catch (error) {
    console.error('Error fetching responsible people:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch responsible people' });
  }
};

// Get single responsible person
const getResponsibleById = async (req, res) => {
  try {
    const { id } = req.params;
    const [responsible] = await db.query(
      'SELECT * FROM responsible WHERE id = ?',
      [id]
    );
    
    if (responsible.length === 0) {
      return res.status(404).json({ success: false, message: 'Responsible person not found' });
    }
    
    res.json({ success: true, data: responsible[0] });
  } catch (error) {
    console.error('Error fetching responsible person:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch responsible person' });
  }
};

// Create new responsible person
const createResponsible = async (req, res) => {
  try {
    const { first_name, last_name, phone_number, details, area_of_responsibility } = req.body;
    
    // Validation
    if (!first_name || !last_name || !phone_number) {
      return res.status(400).json({ 
        success: false, 
        message: 'First name, last name, and phone number are required' 
      });
    }
    
    const [result] = await db.query(
      `INSERT INTO responsible (first_name, last_name, phone_number, details, area_of_responsibility) 
       VALUES (?, ?, ?, ?, ?)`,
      [first_name, last_name, phone_number, details || null, area_of_responsibility || null]
    );
    
    res.status(201).json({ 
      success: true, 
      message: 'Responsible person created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Error creating responsible person:', error);
    res.status(500).json({ success: false, message: 'Failed to create responsible person' });
  }
};

// Update responsible person
const updateResponsible = async (req, res) => {
  try {
    const { id } = req.params;
    const { first_name, last_name, phone_number, details, area_of_responsibility, is_active } = req.body;
    
    // Check if responsible person exists
    const [existing] = await db.query('SELECT id FROM responsible WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Responsible person not found' });
    }
    
    const updates = [];
    const values = [];
    
    if (first_name !== undefined) {
      updates.push('first_name = ?');
      values.push(first_name);
    }
    if (last_name !== undefined) {
      updates.push('last_name = ?');
      values.push(last_name);
    }
    if (phone_number !== undefined) {
      updates.push('phone_number = ?');
      values.push(phone_number);
    }
    if (details !== undefined) {
      updates.push('details = ?');
      values.push(details);
    }
    if (area_of_responsibility !== undefined) {
      updates.push('area_of_responsibility = ?');
      values.push(area_of_responsibility);
    }
    if (is_active !== undefined) {
      updates.push('is_active = ?');
      values.push(is_active ? 1 : 0);
    }
    
    if (updates.length === 0) {
      return res.status(400).json({ success: false, message: 'No fields to update' });
    }
    
    values.push(id);
    
    await db.query(
      `UPDATE responsible SET ${updates.join(', ')} WHERE id = ?`,
      values
    );
    
    res.json({ success: true, message: 'Responsible person updated successfully' });
  } catch (error) {
    console.error('Error updating responsible person:', error);
    res.status(500).json({ success: false, message: 'Failed to update responsible person' });
  }
};

// Delete (soft delete) responsible person
const deleteResponsible = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if responsible person exists
    const [existing] = await db.query('SELECT id FROM responsible WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Responsible person not found' });
    }
    
    // Soft delete
    await db.query('UPDATE responsible SET is_active = 0 WHERE id = ?', [id]);
    
    res.json({ success: true, message: 'Responsible person deleted successfully' });
  } catch (error) {
    console.error('Error deleting responsible person:', error);
    res.status(500).json({ success: false, message: 'Failed to delete responsible person' });
  }
};

module.exports = {
  getAllResponsible,
  getResponsibleById,
  createResponsible,
  updateResponsible,
  deleteResponsible
};
