const express = require('express');
const router = express.Router();
const {
  getAllAgencies,
  getAgency,
  createAgency,
  updateAgency,
  deleteAgency,
  getAgencyStats
} = require('../controllers/agencyController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.use(authorize('admin'));

router.get('/', getAllAgencies);
router.post('/', createAgency);
router.get('/:id/stats', getAgencyStats);
router.get('/:id', getAgency);
router.put('/:id', updateAgency);
router.delete('/:id', deleteAgency);

module.exports = router;
