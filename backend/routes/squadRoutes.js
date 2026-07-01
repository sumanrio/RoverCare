const express = require('express');
const router = express.Router();
const { getSquads, getMySquad, assignLead, createSquad } = require('../controllers/squadController');
const { protect, adminOnly, teamLeadOnly } = require('../middleware/authMiddleware');

router.get('/', protect, adminOnly, getSquads);
router.get('/my-squad', protect, getMySquad);
router.post('/', protect, adminOnly, createSquad);
router.patch('/:id/assign-lead', protect, adminOnly, assignLead);

module.exports = router;
