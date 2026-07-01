const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const storage = multer.diskStorage({
    destination(req, file, cb) {
        const uploadDir = path.join(__dirname, '../uploads');
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir);
        }
        cb(null, uploadDir);
    },
    filename(req, file, cb) {
        // Log to verify role is received before filename is set
        console.log('req.body.role:', req.body.role);
        const role = req.body.role || 'general';
        cb(null, `qr_${role}.png`);
    }
});

function checkFileType(file, cb) {
    const filetypes = /jpg|jpeg|png/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);

    if (extname && mimetype) {
        return cb(null, true);
    } else {
        cb(new Error('Images only! (jpg, jpeg, png)'));
    }
}

const upload = multer({
    storage,
    fileFilter: function (req, file, cb) {
        checkFileType(file, cb);
    }
});

// @route   POST /api/settings/qr
// @desc    Upload QR Code and/or update UPI ID
// @access  Super Admin / Admin
router.post('/qr', protect, adminOnly, (req, res, next) => {
    upload.single('qrImage')(req, res, function (err) {
        if (err instanceof multer.MulterError) {
            // A Multer error occurred when uploading.
            console.error('Multer error:', err);
            return res.status(400).json({ success: false, message: err.message });
        } else if (err) {
            // An unknown error occurred when uploading.
            console.error('Unknown upload error:', err);
            return res.status(400).json({ success: false, message: err.message });
        }
        // Everything went fine, proceed to the next middleware (the route handler)
        next();
    });
}, (req, res) => {
    let message = 'Settings updated successfully';
    if (req.body.upiId) {
        fs.writeFileSync(path.join(__dirname, '../uploads/upi.json'), JSON.stringify({ upiId: req.body.upiId }));
    }

    if (req.file || req.body.upiId) {
        const role = req.body.role || 'general';
        res.json({
            success: true,
            message: message,
            imagePath: `/uploads/qr_${role}.png`,
            role: role
        });
    } else {
        res.status(400).json({ success: false, message: 'No data provided' });
    }
});

// @route   GET /api/settings/qr
// @desc    Get QR Codes and UPI ID
// @access  Public
router.get('/qr', (req, res) => {
    const upiPath = path.join(__dirname, '../uploads/upi.json');
    let upiId = 'rovercare@upi';
    if (fs.existsSync(upiPath)) {
        upiId = JSON.parse(fs.readFileSync(upiPath, 'utf8')).upiId;
    }

    const getPathIfExists = (filename) => {
        const fullPath = path.join(__dirname, '../uploads', filename);
        return fs.existsSync(fullPath) ? `/uploads/${filename}` : null;
    };

    res.json({
        success: true,
        upiId,
        qrGeneral: getPathIfExists('qr_general.png') || getPathIfExists('qr.png'),
        qrTeamLead: getPathIfExists('qr_team_lead.png'),
        qrVolunteer: getPathIfExists('qr_volunteer.png')
    });
});

module.exports = router;
