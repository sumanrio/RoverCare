const Complaint = require('../models/Complaint');
const User = require('../models/User');
const Squad = require('../models/Squad');
const { sendTelegramAlert } = require('../utils/telegram');
// @desc    Get all complaints
// @route   GET /api/complaints
// @access  Public (or Private based on needs, usually admin/volunteer needs all)
// Public might need a filtered view? For now, let's say public can see all to know mission status.
const getComplaints = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        const total = await Complaint.countDocuments();
        const complaints = await Complaint.find()
            .populate('assignedTo', 'name email')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        res.status(200).json({
            complaints,
            page,
            pages: Math.ceil(total / limit),
            total
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get my assigned complaints & unassigned complaints
// @route   GET /api/complaints/assigned
// @access  Private (Volunteer)
const getAssignedComplaints = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        let query = {};
        if (req.user.role === 'team_lead') {
            query.$or = [
                { teamLead: req.user.id },
                { assignedTo: req.user.id }
            ];
        } else if (req.user.role === 'volunteer') {
            const district = req.user.district;
            const mySquad = await Squad.findOne({ members: req.user.id });
            
            // Build a flexible query to catch all relevant missions
            query.$or = [
                { district: { $regex: new RegExp(`^${district}$`, 'i') } }
            ];
            
            // If they are part of a squad, they should see everything their leader has claimed
            if (mySquad && mySquad.leader) {
                query.$or.push({ teamLead: mySquad.leader });
            }
            
            query.status = { $nin: ['Rescued', 'Treated', 'Resolved', 'Cancelled'] };
        } else {
            query.assignedTo = null;
        }

        const total = await Complaint.countDocuments(query);
        const complaints = await Complaint.find(query)
            .populate('assignedTo', 'name email')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        let totalRescued = 0;
        if (req.user.role === 'team_lead') {
            totalRescued = await Complaint.countDocuments({
                $or: [
                    { teamLead: req.user.id },
                    { district: req.user.district, isSpecialCare: true }
                ],
                status: { $in: ['Rescued', 'Treated', 'Resolved'] }
            });
        }

        res.status(200).json({
            complaints,
            page,
            pages: Math.ceil(total / limit),
            total,
            totalRescued
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get complaints in a specific zone
// @route   GET /api/complaints/zone
// @access  Private (Team Lead)
const getZoneComplaints = async (req, res) => {
    try {
        if (!req.user.zone || req.user.zone === 'Unassigned') {
            return res.status(400).json({ message: 'User has no assigned zone' });
        }
        const query = {
            $or: [
                { zone: req.user.zone },
                { ward: req.user.ward } // If TL has a specific ward assigned
            ],
            status: 'Pending' // Only show unassigned pending tasks in their zone
        };

        const complaints = await Complaint.find(query).sort({ createdAt: -1 });
        res.status(200).json(complaints);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Create a new complaint
// @route   POST /api/complaints
// @access  Public
const createComplaint = async (req, res) => {
    const {
        location,
        description,
        condition,
        imageUrl,
        district,
        localBody,
        zone,
        ward,
        area
    } = req.body;

    if (!location || !description || !condition) {
        return res.status(400).json({ message: 'Please add all required fields' });
    }

    // Sanitize Zone and Ward (extract clean identifiers for routing)
    let cleanZone = zone || 'Unassigned';
    let cleanWard = ward || 'Unassigned';

    if (zone && zone.includes('(')) {
        const zoneMatch = zone.match(/(Zone \d+)/i);
        if (zoneMatch) cleanZone = zoneMatch[1];
    }

    if (ward && (ward.includes('(') || ward.toLowerCase().includes('ward'))) {
        const wardMatch = ward.match(/Ward (\d+)/i);
        if (wardMatch) cleanWard = wardMatch[1];
    }

    try {
        // Find a matching Team Lead based on hierarchical location & Squad coverage
        let assignedLeadId = null;
        let finalSpecialCare = false;

        // 1. BROAD SEARCH: Find any squad matching the District/LocalBody keyword
        const searchKeyword = district || localBody || 'Unassigned';
        if (searchKeyword !== 'Unassigned') {
            const potentialSquads = await Squad.find({
                $or: [
                    { name: { $regex: searchKeyword, $options: 'i' } },
                    { zone: { $regex: searchKeyword, $options: 'i' } }
                ]
            }).populate('leader');

            // Find the first squad with a valid leader
            const squadWithLeader = potentialSquads.find(s => s.leader && s.leader.role === 'team_lead');
            if (squadWithLeader) {
                assignedLeadId = squadWithLeader.leader._id;
            }
        }

        // 2. FINE-GRAINED SEARCH: (Only if broad search failed, though broad should catch most now)
        if (!assignedLeadId && (cleanWard !== 'Unassigned' || cleanZone !== 'Unassigned')) {
             // ... existing granular logic simplified ...
             const fallbackSquad = await Squad.findOne({ 
                $or: [
                    { coveredWards: cleanWard },
                    { zone: cleanZone }
                ]
             }).populate('leader');
             if (fallbackSquad && fallbackSquad.leader) {
                assignedLeadId = fallbackSquad.leader._id;
             }
        }

        // 3. Inherit jurisdictional metadata from the Lead if found
        let finalDistrict = district || 'Unassigned';
        let finalLocalBody = localBody || 'Unassigned';

        if (assignedLeadId) {
            const assignedLead = await User.findById(assignedLeadId);
            if (assignedLead) {
                finalDistrict = assignedLead.district || finalDistrict;
                finalLocalBody = assignedLead.localBody || finalLocalBody;
            }
        } else {
            // Strategic Escalation: If no local lead is found, mark as Special Care for global visibility
            finalSpecialCare = true;
        }

        const complaint = await Complaint.create({
            location,
            description,
            condition,
            imageUrl,
            district: finalDistrict,
            localBody: finalLocalBody,
            zone: cleanZone,
            ward: cleanWard,
            area: area || 'Unassigned',
            teamLead: assignedLeadId,
            isSpecialCare: finalSpecialCare
        });

        // Emit real-time alert to all connected volunteers/admins
        const io = req.app.locals.io;
        if (io) {
            io.emit('new_complaint', {
                _id: complaint._id,
                location: complaint.location,
                condition: complaint.condition,
                description: complaint.description,
                createdAt: complaint.createdAt,
                zone: complaint.zone,
                ward: complaint.ward,
                district: complaint.district,
                localBody: complaint.localBody,
                area: complaint.area,
                isSpecialCare: complaint.isSpecialCare
            });
        }

        // Fire off Telegram Alert instantly if we found a lead
        if (assignedLeadId) {
            const assignedLead = await User.findById(assignedLeadId);
            await sendTelegramAlert(complaint, assignedLead);
        } else {
            await sendTelegramAlert(complaint, null);
        }

        res.status(201).json(complaint);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update complaint status
// @route   PUT /api/complaints/:id
// @access  Private (Admin/Volunteer)
const updateComplaintStatus = async (req, res) => {
    const { status, evidenceImageUrl } = req.body;

    try {
        const complaint = await Complaint.findById(req.params.id);

        if (!complaint) {
            return res.status(404).json({ message: 'Complaint not found' });
        }

        // Permission logic: Admins can update anything. 
        // Volunteers and Team Leads can update if assigned to them, OR if it's in their district (Field Flexibility / Group collaboration)
        const userDistrict = (req.user.district || '').toString().trim().toLowerCase();
        const complaintDistrict = (complaint.district || '').toString().trim().toLowerCase();
        
        const isAuthorized = 
            ['admin', 'superadmin'].includes(req.user.role) || 
            (complaint.assignedTo && complaint.assignedTo.toString() === req.user._id.toString()) || 
            (['volunteer', 'team_lead'].includes(req.user.role) && (
                complaint.isSpecialCare || 
                userDistrict.includes(complaintDistrict) || 
                complaintDistrict.includes(userDistrict) || 
                complaintDistrict === 'unassigned'
            ));

        if (!isAuthorized) {
            console.log(`[Auth Failure] User ${req.user.name} (${req.user.role}) in ${userDistrict} tried to update mission in ${complaintDistrict}`);
            return res.status(401).json({ message: 'Not authorized to update this complaint' });
        }

        // Field Flexibility: Automatically assign/re-assign the mission to the volunteer/lead who is actually performing the update
        if (['volunteer', 'team_lead'].includes(req.user.role)) {
            complaint.assignedTo = req.user._id;
            
            // Strategic Adoption: If a Team Lead claims a mission (especially Special Care), 
            // we attach it to their command so it shows up in their dashboard and their squad's view.
            if (req.user.role === 'team_lead') {
                complaint.teamLead = req.user._id;
                // Sync district for squad visibility
                if (req.user.district && req.user.district !== 'Unassigned') {
                    complaint.district = req.user.district;
                }
            }
        }

        if (evidenceImageUrl) {
            complaint.evidenceImageUrl = evidenceImageUrl;
        }

        const oldStatus = complaint.status;
        complaint.status = status || complaint.status;
        const updatedComplaint = await complaint.save();

        // AWARD POINTS & BADGES IF TASK JUST COMPLETED
        const completionStatuses = ['Rescued', 'Treated', 'Resolved / Treated'];
        if (completionStatuses.includes(status) && !completionStatuses.includes(oldStatus) && complaint.assignedTo) {
            const volunteer = await User.findById(complaint.assignedTo);
            if (volunteer) {
                volunteer.rescuesCount += 1;
                volunteer.points += 50; // Base points per rescue

                // Badge Logic
                const currentBadges = volunteer.badges || [];
                // Badge Logic synchronization with Roadmap
                const badgeThresholds = [
                    { key: 'Scout', req: 5 },
                    { key: 'Guardian', req: 10 },
                    { key: 'Hero', req: 20 },
                    { key: 'Leader', req: 30 },
                    { key: 'Legend', req: 50 },
                    { key: 'Angel', req: 100 }
                ];

                badgeThresholds.forEach(b => {
                    if (volunteer.rescuesCount >= b.req && !currentBadges.includes(b.key)) {
                        volunteer.badges.push(b.key);
                    }
                });

                // CUSTOM: Special Care Achievement
                if (complaint.isSpecialCare && !currentBadges.includes('Specialist')) {
                    volunteer.badges.push('Specialist');
                }

                await volunteer.save();

                // Real-time achievement/completion alert
                const io = req.app.locals.io;
                if (io) {
                    const lastBadge = volunteer.badges.length > currentBadges.length ? volunteer.badges[volunteer.badges.length - 1] : null;
                    const message = lastBadge
                        ? `Achievement Unlocked! You are now a ${lastBadge}!`
                        : `Mission Complete! Your status has been updated. (+50 Points)`;

                    io.to(`user_${volunteer._id}`).emit('achievement_unlocked', {
                        message,
                        badges: volunteer.badges,
                        points: volunteer.points,
                        rescuesCount: volunteer.rescuesCount
                    });
                }
            }
        }

        res.status(200).json(updatedComplaint);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Assign complaint to volunteer
// @route   PUT /api/complaints/:id/assign
// @access  Private (Admin/Team Lead)
const assignComplaint = async (req, res) => {
    const { volunteerId } = req.body;

    try {
        const complaint = await Complaint.findById(req.params.id);

        if (!complaint) {
            return res.status(404).json({ message: 'Complaint not found' });
        }

        // Check if authorized: Admin/SuperAdmin can assign anything.
        // Team Lead can only assign if they are the designated lead for this complaint.
        if (
            req.user.role !== 'admin' &&
            req.user.role !== 'superadmin' &&
            complaint.teamLead?.toString() !== req.user.id
        ) {
            return res.status(401).json({ message: 'Not authorized to assign this complaint' });
        }

        complaint.assignedTo = volunteerId;
        complaint.status = 'In Progress'; // Automatically set to in progress when assigned
        const updatedComplaint = await complaint.save();

        // Emit real-time alert to the specific volunteer
        const io = req.app.locals.io;
        if (io) {
            io.to(`user_${volunteerId}`).emit('mission_assigned', {
                message: 'You have been assigned a new mission!',
                complaint: updatedComplaint
            });
        }

        res.status(200).json(updatedComplaint);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get special care complaints
// @route   GET /api/complaints/special-care
// @access  Private (Volunteer/TeamLead)
const getSpecialCareComplaints = async (req, res) => {
    try {
        const complaints = await Complaint.find({ isSpecialCare: true, status: 'Pending' })
            .sort({ createdAt: -1 });
        res.status(200).json(complaints);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    getComplaints,
    getAssignedComplaints,
    getZoneComplaints,
    createComplaint,
    updateComplaintStatus,
    assignComplaint,
    getSpecialCareComplaints
};
