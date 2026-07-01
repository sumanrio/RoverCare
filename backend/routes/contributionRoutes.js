const express = require('express');
const router = express.Router();
const { getContributions, getRecentDonations, addContribution } = require('../controllers/contributionController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.get('/recent', getRecentDonations);          // Public — recent donations feed
router.get('/', protect, adminOnly, getContributions);
router.post('/', addContribution);

module.exports = router;
