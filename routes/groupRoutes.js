const express = require('express');
const router = express.Router();
const {
  createGroup,
  getAllGroups,
  getGroupById,
  updateGroup,
  submitGroup,
  deleteGroup
} = require('../controllers/groupController');
const { protect, authorize } = require('../middleware/auth');
const { activityLogger } = require('../middleware/activityLogger');
const upload = require('../middleware/upload');

router.use(protect);

// Handle file uploads with multer - accepts any files with pattern flight_ticket_* or train_ticket_*
router.post('/', 
  authorize('wakil', 'admin'),
  upload.any(),
  activityLogger('CREATE', 'GROUP', (req, res) => `Created group: ${req.body.group_name || req.body.group_code}`),
  createGroup
);

router.get('/', getAllGroups);
router.get('/:id', getGroupById);

router.put('/:id', 
  authorize('wakil', 'checker', 'admin'),
  upload.any(),
  activityLogger('UPDATE', 'GROUP', (req, res) => `Updated group: ${req.body.group_name || req.body.group_code || req.params.id}`),
  updateGroup
);

router.post('/:id/submit', 
  authorize('wakil', 'admin'), 
  activityLogger('SUBMIT', 'GROUP', (req) => `Submitted group #${req.params.id} for review`),
  submitGroup
);

router.delete('/:id', 
  authorize('wakil', 'admin'), 
  activityLogger('DELETE', 'GROUP', (req) => `Deleted group #${req.params.id}`),
  deleteGroup
);

module.exports = router;
