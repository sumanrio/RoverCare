const Squad = require('../models/Squad');
const User = require('../models/User');

// @desc    Get all squads with populated leaders and members
// @route   GET /api/squads
// @access  Private/Admin
const getSquads = async (req, res) => {
    try {
        const squads = await Squad.find({})
            .populate('leader', '_id name email zone rescuesCount')
            .populate('members', '_id name email zone rescuesCount');
        res.status(200).json(squads);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get a single squad (for Team Lead)
// @route   GET /api/squads/my-squad
// @access  Private/TeamLead
const getMySquad = async (req, res) => {
    try {
        // Find squad where user is the leader or a member
        const squad = await Squad.findOne({
            $or: [
                { leader: req.user._id },
                { members: req.user._id }
            ]
        })
            .populate('leader', '_id name email zone rescuesCount')
            .populate('members', '_id name email zone rescuesCount badges');

        if (!squad) {
            return res.status(404).json({ message: 'No squad assigned' });
        }
        res.status(200).json(squad);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Assign a team lead to a squad
// @route   POST /api/squads/:id/assign-lead
// @access  Private/Admin
const assignLead = async (req, res) => {
    const { userId } = req.body;
    try {
        const squad = await Squad.findById(req.params.id);
        const user = await User.findById(userId);

        if (!squad || !user) {
            return res.status(404).json({ message: 'Squad or User not found' });
        }

        // 1. Demote old leader if any (or just leave them as team_lead, but let's assume one lead per squad)
        // If the user is already lead elsewhere, maybe check that?

        // 2. Promote user to team_lead and clear promotion request status if it was active
        user.role = 'team_lead';
        user.zone = squad.zone;
        user.promotionRequested = false;
        await user.save();

        // 3. Update squad leader
        squad.leader = user._id;

        // Ensure leader is also in members list if not already
        if (!squad.members.includes(user._id)) {
            squad.members.push(user._id);
        }

        await squad.save();
        res.status(200).json(squad);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Manually create a squad
// @route   POST /api/squads
// @access  Private/Admin
const createSquad = async (req, res) => {
    const { name, zone } = req.body;
    try {
        const squad = await Squad.create({ name, zone });
        res.status(201).json(squad);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    getSquads,
    getMySquad,
    assignLead,
    createSquad
};
