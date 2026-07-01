const express = require('express');
const router = express.Router();
const {
    getComplaints,
    getAssignedComplaints,
    getZoneComplaints,
    createComplaint,
    updateComplaintStatus,
    assignComplaint,
    getSpecialCareComplaints
} = require('../controllers/complaintController');
const { protect, adminOnly, teamLeadOnly } = require('../middleware/authMiddleware');

router.get('/', getComplaints);
router.post('/', createComplaint);
router.get('/assigned', protect, getAssignedComplaints);
router.get('/zone', protect, teamLeadOnly, getZoneComplaints);
router.get('/special-care', protect, getSpecialCareComplaints);
router.put('/:id', protect, updateComplaintStatus);
router.put('/:id/assign', protect, teamLeadOnly, assignComplaint);

module.exports = router;
