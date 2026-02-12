const express = require('express');
const router = express.Router();
const {
  getActivities,
  getActivityStats
} = require('../controllers/activityController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.use(authorize('admin'));

router.get('/', getActivities);
router.get('/stats', getActivityStats);

module.exports = router;
