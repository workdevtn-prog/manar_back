const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  getRecentActivities,
  getChartsData,
  getUpcomingFlights,
  getContacts
} = require('../controllers/dashboardController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/stats', getDashboardStats);
router.get('/activities', getRecentActivities);
router.get('/charts', authorize('admin', 'checker', 'amaliyat'), getChartsData);
router.get('/upcoming-flights', getUpcomingFlights);
router.get('/contacts', getContacts);

module.exports = router;
