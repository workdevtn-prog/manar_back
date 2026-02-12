const express = require('express');
const router = express.Router();
const {
  getDashboardAnalytics,
  getMonthlyStats,
  getAgencyPerformance,
  getWorkerPerformance,
  getOrderDistribution,
  getRevenueTrends,
  getTopPerformers
} = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.use(authorize('admin'));

router.get('/dashboard', getDashboardAnalytics);
router.get('/monthly', getMonthlyStats);
router.get('/agencies', getAgencyPerformance);
router.get('/workers', getWorkerPerformance);
router.get('/orders', getOrderDistribution);
router.get('/revenue', getRevenueTrends);
router.get('/top-performers', getTopPerformers);

module.exports = router;
