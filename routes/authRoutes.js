const express = require('express');
const router = express.Router();
const {
  register,
  login,
  getMe,
  updatePassword
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { activityLogger } = require('../middleware/activityLogger');

router.post('/register', 
  activityLogger('CREATE', 'USER', (req) => `New user registered: ${req.body.username}`),
  register
);
router.post('/login', 
  activityLogger('LOGIN', 'USER', (req) => `User logged in: ${req.body.username}`),
  login
);
router.get('/me', protect, getMe);
router.put('/updatepassword', 
  protect, 
  activityLogger('UPDATE', 'USER', (req) => `User updated password`),
  updatePassword
);

module.exports = router;
