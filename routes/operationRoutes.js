const express = require('express');
const router = express.Router();
const {
  checkGroup,
  amaliyatApproveGroup,
  amaliyatRejectGroup,
  assignToAmaliyat,
  completeOperation,
  addRemark,
  getRemarks,
  updateActivityStatus,
  updateTransportVehicle,
  updateFlight,
  updateHotel,
  updateTransportation,
  updateUmrahActivity,
  addCustomActivity,
  addFlight,
  addHotel,
  addTransportation,
  addUmrahActivity,
  deleteActivity,
  getRecycleBin,
  restoreActivity,
  permanentlyDeleteActivity,
  updateStatuses,
  getResponsibleTasks
} = require('../controllers/operationController');
const { protect, authorize } = require('../middleware/auth');
const { activityLogger } = require('../middleware/activityLogger');

router.use(protect);

router.post('/check/:id', 
  authorize('checker', 'admin'), 
  activityLogger('APPROVE', 'GROUP', (req) => `Checked and ${req.body.approved ? 'approved' : 'rejected'} group #${req.params.id}`),
  checkGroup
);
router.post('/amaliyat-approve/:id', 
  authorize('amaliyat', 'admin'), 
  activityLogger('APPROVE', 'GROUP', () => `Amaliyat approved group #${arguments[0].params.id}`),
  amaliyatApproveGroup
);
router.post('/amaliyat-reject/:id', 
  authorize('amaliyat', 'admin'), 
  activityLogger('REJECT', 'GROUP', () => `Amaliyat rejected group #${arguments[0].params.id}`),
  amaliyatRejectGroup
);
router.post('/assign/:id', authorize('checker', 'admin'), assignToAmaliyat);
router.post('/complete/:id', authorize('amaliyat', 'admin'), completeOperation);
router.post('/remark/:id', addRemark);
router.get('/remarks/:id', getRemarks);
router.put('/activity-status', authorize('amaliyat', 'admin'), updateActivityStatus);
router.put('/transport/:id/vehicle', authorize('amaliyat', 'admin'), updateTransportVehicle);

// Edit routes for Amaliyat
router.put('/flight/:id', 
  authorize('amaliyat', 'admin'), 
  activityLogger('UPDATE', 'FLIGHT', (req) => `Updated flight #${req.params.id}`),
  updateFlight
);
router.put('/hotel/:id', 
  authorize('amaliyat', 'admin'), 
  activityLogger('UPDATE', 'HOTEL', (req) => `Updated hotel booking #${req.params.id}`),
  updateHotel
);
router.put('/transportation/:id', 
  authorize('amaliyat', 'admin'), 
  activityLogger('UPDATE', 'TRANSPORTATION', (req) => `Updated transportation #${req.params.id}`),
  updateTransportation
);
router.put('/umrah-activity/:id', 
  authorize('amaliyat', 'admin'), 
  activityLogger('UPDATE', 'UMRAH', (req) => `Updated umrah activity #${req.params.id}`),
  updateUmrahActivity
);

// Add activity routes
router.post('/group/:groupId/custom-activity', 
  authorize('amaliyat', 'admin'), 
  activityLogger('CREATE', 'OPERATION', (req) => `Added custom activity to group #${req.params.groupId}`),
  addCustomActivity
);
router.post('/group/:groupId/flight', 
  authorize('amaliyat', 'admin'), 
  activityLogger('CREATE', 'FLIGHT', (req) => `Added flight to group #${req.params.groupId}`),
  addFlight
);
router.post('/group/:groupId/hotel', 
  authorize('amaliyat', 'admin'), 
  activityLogger('CREATE', 'HOTEL', (req) => `Added hotel booking to group #${req.params.groupId}`),
  addHotel
);
router.post('/group/:groupId/transportation', 
  authorize('amaliyat', 'admin'), 
  activityLogger('CREATE', 'TRANSPORTATION', (req) => `Added transportation to group #${req.params.groupId}`),
  addTransportation
);
router.post('/group/:groupId/umrah-activity', 
  authorize('amaliyat', 'admin'), 
  activityLogger('CREATE', 'UMRAH', (req) => `Added umrah activity to group #${req.params.groupId}`),
  addUmrahActivity
);

// Delete and recycle bin routes
router.delete('/activity', 
  authorize('amaliyat', 'admin'), 
  activityLogger('DELETE', 'OPERATION', (req) => `Deleted ${req.body.activityType} activity #${req.body.activityId}`),
  deleteActivity
);
router.get('/recycle-bin', authorize('amaliyat', 'admin'), getRecycleBin);
router.post('/recycle-bin/restore/:id', 
  authorize('amaliyat', 'admin'), 
  activityLogger('RESTORE', 'OPERATION', (req) => `Restored activity #${req.params.id} from recycle bin`),
  restoreActivity
);
router.delete('/recycle-bin/:id', 
  authorize('admin'), 
  activityLogger('DELETE', 'OPERATION', (req) => `Permanently deleted activity #${req.params.id}`),
  permanentlyDeleteActivity
);

// Status update route
router.post('/update-statuses', 
  authorize('amaliyat', 'admin'), 
  activityLogger('UPDATE', 'OPERATION', () => `Updated activity statuses for operations`),
  updateStatuses
);

// Get tasks by responsible people
router.get('/responsible-tasks', 
  authorize('amaliyat', 'admin'), 
  getResponsibleTasks
);

module.exports = router;
