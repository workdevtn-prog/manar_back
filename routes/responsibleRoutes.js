const express = require('express');
const router = express.Router();
const responsibleController = require('../controllers/responsibleController');
const { protect, authorize } = require('../middleware/auth');

// Protect all routes
router.use(protect);

// Get all responsible people
router.get('/', responsibleController.getAllResponsible);

// Get single responsible person
router.get('/:id', responsibleController.getResponsibleById);

// Create new responsible person (admin only)
router.post('/', authorize('admin'), responsibleController.createResponsible);

// Update responsible person (admin only)
router.put('/:id', authorize('admin'), responsibleController.updateResponsible);

// Delete responsible person (admin only)
router.delete('/:id', authorize('admin'), responsibleController.deleteResponsible);

module.exports = router;
