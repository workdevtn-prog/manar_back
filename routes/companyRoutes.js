const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getAllHotels,
  getHotelById,
  createHotel,
  updateHotel,
  deleteHotel,
  getHotelsByCity,
  getAllTransportCompanies,
  getTransportCompanyById,
  createTransportCompany,
  updateTransportCompany,
  deleteTransportCompany,
  getVehiclesByCompany,
  getAllVehicleTypes,
  createVehicleType,
  updateVehicleType,
  deleteVehicleType,
  getCompanyVehicleTypes
} = require('../controllers/companyController');

// Hotels routes
router.get('/hotels', protect, getAllHotels);
router.get('/hotels/city/:city', protect, getHotelsByCity);
router.get('/hotels/:id', protect, getHotelById);
router.post('/hotels', protect, authorize('admin'), createHotel);
router.put('/hotels/:id', protect, authorize('admin'), updateHotel);
router.delete('/hotels/:id', protect, authorize('admin'), deleteHotel);

// Transport companies routes
router.get('/transport', protect, getAllTransportCompanies);
router.get('/transport/:id', protect, getTransportCompanyById);
router.get('/transport/:id/vehicles', protect, getVehiclesByCompany);
router.get('/transport/:id/vehicle-types', protect, getCompanyVehicleTypes);
router.post('/transport', protect, authorize('admin'), createTransportCompany);
router.put('/transport/:id', protect, authorize('admin'), updateTransportCompany);
router.delete('/transport/:id', protect, authorize('admin'), deleteTransportCompany);

// Vehicle types routes
router.get('/vehicle-types', protect, getAllVehicleTypes);
router.post('/vehicle-types', protect, authorize('admin'), createVehicleType);
router.put('/vehicle-types/:id', protect, authorize('admin'), updateVehicleType);
router.delete('/vehicle-types/:id', protect, authorize('admin'), deleteVehicleType);

module.exports = router;
