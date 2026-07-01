const Complaint = require('../models/Complaint');
const User = require('../models/User');

// @desc    Get application statistics
// @route   GET /api/stats
// @access  Public
const getStats = async (req, res) => {
    try {
        const totalComplaints = await Complaint.countDocuments();
        const totalUsers = await User.countDocuments(); // This includes volunteers, admins, superadmins

        // If you want specific volunteer count:
        const totalVolunteers = await User.countDocuments({ role: 'volunteer' });

        res.status(200).json({
            totalRescues: totalComplaints,
            totalVolunteers: totalVolunteers,
            totalUsers: totalUsers
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    getStats
};
