const Contribution = require('../models/Contribution');

// @desc    Get all contributions
// @route   GET /api/contributions
// @access  Private (Admin)
const getContributions = async (req, res) => {
    try {
        const contributions = await Contribution.find();
        res.status(200).json(contributions);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get recent contributions (public, anonymised)
// @route   GET /api/contributions/recent
// @access  Public
const getRecentDonations = async (req, res) => {
    try {
        const recent = await Contribution.find()
            .sort({ date: -1 })
            .limit(10)
            .select('donorName amount paymentMethod date');

        // Partially mask donor name for privacy
        const masked = recent.map(c => ({
            _id: c._id,
            donorName: maskName(c.donorName),
            amount: c.amount,
            paymentMethod: c.paymentMethod,
            date: c.date
        }));

        res.status(200).json(masked);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

function maskName(name) {
    if (!name) return '***';
    const parts = name.trim().split(' ');
    return parts.map(p => p.charAt(0).toUpperCase() + '***').join(' ');
}

// @desc    Add a contribution
// @route   POST /api/contributions
// @access  Public
const addContribution = async (req, res) => {
    const { donorName, amount, paymentMethod, transactionId } = req.body;

    if (!donorName || !amount) {
        return res.status(400).json({ message: 'Please add donor name and amount' });
    }

    try {
        const contribution = await Contribution.create({
            donorName,
            amount,
            paymentMethod,
            transactionId
        });
        res.status(201).json(contribution);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    getContributions,
    getRecentDonations,
    addContribution
};
