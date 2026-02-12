const express = require('express');
const router = express.Router();
const {
  getAllUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  getUsersByRole,
  changePassword,
  toggleBlockUser
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');
const { activityLogger } = require('../middleware/activityLogger');

router.use(protect);

// Admin only routes
router.get('/', authorize('admin'), getAllUsers);
router.post('/', 
  authorize('admin'), 
  activityLogger('CREATE', 'USER', (req) => `Created user: ${req.body.username}`),
  createUser
);
router.get('/role/:role', getUsersByRole);
router.get('/:id', authorize('admin'), getUser);
router.put('/:id', 
  authorize('admin'), 
  activityLogger('UPDATE', 'USER', (req) => `Updated user #${req.params.id}`),
  updateUser
);
router.delete('/:id', 
  authorize('admin'), 
  activityLogger('DELETE', 'USER', (req) => `Deleted user #${req.params.id}`),
  deleteUser
);
router.put('/:id/password', 
  activityLogger('UPDATE', 'USER', (req) => `Changed password for user #${req.params.id}`),
  changePassword
);
router.put('/:id/block', 
  authorize('admin'), 
  activityLogger('BLOCK', 'USER', (req) => `${req.body.is_blocked ? 'Blocked' : 'Unblocked'} user #${req.params.id}`),
  toggleBlockUser
);

module.exports = router;
