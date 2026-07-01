const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { registerUser, loginUser, approveUser, getMe, updateProfile, getUsers, deleteUser, getVolunteers, getZoneVolunteers, sendOtp, verifyOtp, promoteToTeamLead, sendResetOtp, verifyResetOtp, resetPasswordWithOtp, requestPromotion } = require('../controllers/authController');
const { protect, superAdminOnly, adminOnly, teamLeadOnly } = require('../middleware/authMiddleware');

const storage = multer.diskStorage({
    destination(req, file, cb) {
        cb(null, 'uploads/');
    },
    filename(req, file, cb) {
        cb(null, `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`);
    }
});
const upload = multer({ storage });

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/send-otp', sendOtp);
router.post('/verify-otp', verifyOtp);
router.post('/send-reset-otp', sendResetOtp);
router.post('/verify-reset-otp', verifyResetOtp);
router.post('/reset-password', resetPasswordWithOtp);
router.get('/me', protect, getMe);
router.put('/profile', protect, upload.single('profilePic'), updateProfile);
router.get('/users', protect, superAdminOnly, getUsers);
router.put('/request-promotion', protect, requestPromotion);
router.get('/volunteers', protect, adminOnly, getVolunteers);
router.get('/zone-volunteers', protect, teamLeadOnly, getZoneVolunteers);
router.delete('/users/:id', protect, superAdminOnly, deleteUser);
router.put('/users/:id/approve', protect, superAdminOnly, approveUser);
router.put('/users/:id/promote', protect, adminOnly, promoteToTeamLead);

module.exports = router;
