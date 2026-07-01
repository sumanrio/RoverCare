const User = require('../models/User');
const Squad = require('../models/Squad');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { sendOtpEmail } = require('../utils/mailer');

// In-memory OTP store: { email -> { otp, name, password, expiresAt } }
const otpStore = new Map();

// Generate JWT
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: '30d',
    });
};

// @desc    Register a new user (Volunteer or Admin)
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ message: 'Please add all fields' });
    }

    try {
        // Check if user exists
        const userExists = await User.findOne({ email });

        if (userExists) {
            return res.status(400).json({ message: 'User already exists' });
        }

        // Create user
        const user = await User.create({
            name,
            email,
            password,
            role: role || 'volunteer',
            approved: role === 'admin' ? true : false // Admins created by SuperAdmin are auto-approved
        });

        if (user) {
            res.status(201).json({
                _id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                approved: user.approved,
                token: generateToken(user.id)
            });
        } else {
            res.status(400).json({ message: 'Invalid user data' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const approveUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (user) {
            user.approved = true;
            await user.save();
            res.status(200).json({ message: 'User approved' });
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Authenticate a user
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await User.findOne({ email });

        if (user && (await user.matchPassword(password))) {
            // Removed manual approval gate for volunteers
            res.json({
                _id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                approved: user.approved,
                token: generateToken(user.id)
            });
        } else {
            res.status(401).json({ message: 'Invalid credentials' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get user data
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
    res.status(200).json(req.user);
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);

        if (user) {
            user.name = req.body.name || user.name;
            user.phone = req.body.phone !== undefined ? req.body.phone : user.phone;
            user.area = req.body.address !== undefined ? req.body.address : user.area;

            if (req.file) {
                // If using multer, path will be in req.file.path depending on setup
                // Let's assume it saves to uploads/ folder and we store the relative path
                user.profilePic = `/uploads/${req.file.filename}`;
            }

            const updatedUser = await user.save();

            res.json({
                _id: updatedUser._id,
                name: updatedUser.name,
                email: updatedUser.email,
                role: updatedUser.role,
                phone: updatedUser.phone,
                area: updatedUser.area,
                profilePic: updatedUser.profilePic,
                token: generateToken(updatedUser._id) // optionally return token if needed, or omit
            });
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all users
// @route   GET /api/auth/users
// @access  Private/Admin (SuperAdmin)
const getUsers = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        const total = await User.countDocuments();
        const users = await User.find({})
            .select('-password')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        res.status(200).json({
            users,
            page,
            pages: Math.ceil(total / limit),
            total
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete user
// @route   DELETE /api/auth/users/:id
// @access  Private/Admin (SuperAdmin)
const deleteUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (user) {
            await user.deleteOne();
            res.status(200).json({ message: 'User removed' });
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all volunteers
// @route   GET /api/auth/volunteers
// @access  Private/Admin
const getVolunteers = async (req, res) => {
    try {
        const volunteers = await User.find({ role: { $in: ['volunteer', 'team_lead'] } }).select('-password');
        res.status(200).json(volunteers);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get volunteers in a specific zone
// @route   GET /api/auth/zone-volunteers
// @access  Private/TeamLead
const getZoneVolunteers = async (req, res) => {
    try {
        if (!req.user.district || !req.user.localBody) {
            return res.status(400).json({ message: 'User has no assigned district/node' });
        }

        // Find volunteers in the same nodal command (District + Local Body)
        // This allows Team Leads to coordinate with anyone in their immediate city/node.
        const volunteers = await User.find({
            role: 'volunteer',
            district: req.user.district,
            localBody: req.user.localBody
        }).select('-password');

        res.status(200).json(volunteers);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Send OTP to volunteer email before registration
// @route   POST /api/auth/send-otp
// @access  Public
const sendOtp = async (req, res) => {
    const { name, email, password, district, localBody, zone, ward, area, role } = req.body;

    if (!name || !email || !password || !district || !localBody) {
        return res.status(400).json({ message: 'Please provide all fields' });
    }

    try {
        // Check if email already registered
        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ message: 'An account with this email already exists' });
        }

        // Generate 6-digit OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = Date.now() + 3 * 60 * 1000; // 3 minutes

        // Store OTP data temporarily
        otpStore.set(email, { otp, name, password, district, localBody, zone, ward, area, role: role || 'volunteer', expiresAt });

        // Send OTP email
        try {
            await sendOtpEmail(email, otp, name);
            console.log(`[OTP SENT] Email: ${email} | OTP: ${otp}`);
            res.status(200).json({ message: 'OTP sent successfully to your email' });
        } catch (mailError) {
            console.log('\n========================================');
            console.log(`[DEV FALLBACK] Email sending failed: ${mailError.message}`);
            console.log(`[DEV FALLBACK] OTP for ${email}: ${otp}`);
            console.log('========================================\n');
            res.status(200).json({ 
                message: `OTP email failed. Use this code: ${otp}`,
                dev_otp: otp 
            });
        }
    } catch (error) {
        console.error('OTP send error:', error);
        res.status(500).json({ message: 'Internal server error during OTP generation' });
    }
};

// @desc    Verify OTP and create volunteer account
// @route   POST /api/auth/verify-otp
// @access  Public
const verifyOtp = async (req, res) => {
    const { email, otp } = req.body;

    if (!email || !otp) {
        return res.status(400).json({ message: 'Email and OTP are required' });
    }

    const record = otpStore.get(email);

    if (!record) {
        return res.status(400).json({ message: 'No OTP found for this email. Please request a new one.' });
    }

    if (Date.now() > record.expiresAt) {
        otpStore.delete(email);
        return res.status(400).json({ message: 'OTP has expired. Please request a new one.' });
    }

    // Validate OTP
    if (record.otp !== otp.trim()) {
        return res.status(400).json({ message: 'Invalid OTP. Please check and try again.' });
    }

    try {
        // OTP valid — create the volunteer account
        const user = await User.create({
            name: record.name,
            email,
            password: record.password,
            role: record.role || 'volunteer',
            approved: true, // Auto-approve on verification
            district: record.district,
            localBody: record.localBody,
            zone: record.zone,
            ward: record.ward,
            area: record.area
        });

        // Hierarchical Auto-assignment: Priority [Ward > Zone > Local Body > District]
        try {
            let squad = null;
            const scrub = (str) => (str || '').toString().trim();
            const ward = scrub(record.ward);
            const zone = scrub(record.zone);
            const localBody = scrub(record.localBody);
            const district = scrub(record.district);

            // Escape special regex characters
            const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

            // 1. Highest Precision: Ward Match
            if (ward) {
                squad = await Squad.findOne({ coveredWards: ward });
            }

            // 2. High Precision: Zone Match (Case-insensitive search)
            if (!squad && zone) {
                squad = await Squad.findOne({ 
                    $or: [
                        { zone: { $regex: new RegExp(`^${escape(zone)}$`, 'i') } },
                        { name: { $regex: new RegExp(`^${escape(zone)}`, 'i') } }
                    ]
                });
            }

            // 3. Medium Precision: Local Body Match (e.g., Tiruvottiyur)
            if (!squad && localBody) {
                squad = await Squad.findOne({ 
                    $or: [
                        { zone: { $regex: new RegExp(escape(localBody), 'i') } },
                        { name: { $regex: new RegExp(escape(localBody), 'i') } }
                    ]
                });
            }

            // 4. Low Precision: District-wide Hub (e.g., Chennai Command Hub)
            if (!squad && district) {
                squad = await Squad.findOne({ 
                    $or: [
                        { zone: { $regex: new RegExp(escape(district), 'i') } },
                        { name: { $regex: new RegExp(escape(district), 'i') } }
                    ]
                });
            }

            if (squad) {
                const isMember = squad.members.some(m => m && m.toString() === user._id.toString());
                if (!isMember) {
                    squad.members.push(user._id);
                    await squad.save();
                }
            } else {
                // IMPORTANT: Normalize name to ALL CAPS to avoid "Shadow Squads" 
                // because of unique index case-sensitivity.
                const rawName = `${zone || localBody || district || 'Unmapped'}`;
                const squadName = `${rawName.toUpperCase()} FIRST SQUAD`;
                
                try {
                    await Squad.create({
                        name: squadName,
                        zone: (zone || localBody || district || 'Active Sector').toUpperCase(),
                        members: [user._id]
                    });
                } catch (createErr) {
                    // Fallback recovery (using normalized name)
                    const existingSquad = await Squad.findOne({ name: squadName });
                    if (existingSquad) {
                        if (!existingSquad.members.some(m => m && m.toString() === user._id.toString())) {
                            existingSquad.members.push(user._id);
                            await existingSquad.save();
                        }
                    }
                }
            }
        } catch (err) {
            console.error("Critical Squad Auto-Assign Recovery Logic failed:", err);
        }

        // Clean up OTP
        otpStore.delete(email);

        res.status(201).json({
            _id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            approved: user.approved,
            token: generateToken(user.id)
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Promote volunteer to Team Lead and set zone
// @route   PUT /api/auth/users/:id/promote
// @access  Private/Admin
const promoteToTeamLead = async (req, res) => {
    try {
        const { zone } = req.body;
        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        user.role = 'team_lead';
        user.promotionRequested = false;
        if (zone) user.zone = zone;
        const updatedUser = await user.save();

        // 🚀 CUSTOM: Also update the squad leader
        if (zone) {
            const squad = await Squad.findOne({ zone });
            if (squad) {
                squad.leader = user._id;
                if (!squad.members.includes(user._id)) squad.members.push(user._id);
                await squad.save();
            } else {
                // If squad doesn't exist yet, create one
                await Squad.create({
                    name: `${zone} Lead Squad`,
                    zone: zone,
                    leader: user._id,
                    members: [user._id]
                });
            }
        }

        res.status(200).json(updatedUser);
    } catch (error) {
        console.error("Promote Error:", error);
        res.status(500).json({ message: error.message });
    }
};

// @desc    Send OTP for password reset
// @route   POST /api/auth/send-reset-otp
// @access  Public (or Private)
const sendResetOtp = async (req, res) => {
    const { email } = req.body;

    if (!email) {
        return res.status(400).json({ message: 'Email is required' });
    }

    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: 'No account found with this email' });
        }

        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = Date.now() + 10 * 60 * 1000;

        otpStore.set(`reset:${email}`, { otp, expiresAt });

        await sendOtpEmail(email, otp, user.name);

        res.status(200).json({ message: 'Verification code sent to your email' });
    } catch (error) {
        console.error('Reset OTP error:', error);
        res.status(500).json({ message: 'Failed to send verification code' });
    }
};

// @desc    Verify OTP only
// @route   POST /api/auth/verify-reset-otp
// @access  Public
const verifyResetOtp = async (req, res) => {
    const { email, otp } = req.body;
    if (!email || !otp) {
        return res.status(400).json({ message: 'Email and OTP required' });
    }

    const record = otpStore.get(`reset:${email}`);
    if (!record) return res.status(400).json({ message: 'No verification request found' });
    if (Date.now() > record.expiresAt) return res.status(400).json({ message: 'Verification code expired' });
    if (record.otp !== otp.trim()) return res.status(400).json({ message: 'Invalid verification code' });

    res.status(200).json({ message: 'OTP verified successfully' });
};

// @desc    Verify OTP and reset password
// @route   POST /api/auth/reset-password
// @access  Public
const resetPasswordWithOtp = async (req, res) => {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
        return res.status(400).json({ message: 'All fields are required' });
    }

    const record = otpStore.get(`reset:${email}`);

    if (!record) {
        return res.status(400).json({ message: 'No verification request found' });
    }

    if (Date.now() > record.expiresAt) {
        otpStore.delete(`reset:${email}`);
        return res.status(400).json({ message: 'Verification code expired' });
    }

    if (record.otp !== otp.trim()) {
        return res.status(400).json({ message: 'Invalid verification code' });
    }

    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        user.password = newPassword;
        await user.save();

        otpStore.delete(`reset:${email}`);

        res.status(200).json({ message: 'Password updated successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Request promotion to Team Lead
// @route   PUT /api/auth/request-promotion
// @access  Private
const requestPromotion = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Ensure they really have all achievements (100 rescues for Guardian Angel)
        if (user.rescuesCount < 100) {
            return res.status(400).json({ message: 'You must complete 100 rescues to request promotion.' });
        }

        user.promotionRequested = true;
        const updatedUser = await user.save();

        res.status(200).json({
            message: 'Promotion request submitted successfully.',
            user: {
                _id: updatedUser._id,
                name: updatedUser.name,
                role: updatedUser.role,
                promotionRequested: updatedUser.promotionRequested
            }
        });
    } catch (error) {
        console.error('Promotion Request error:', error);
        res.status(500).json({ message: error.message });
    }
}

module.exports = {
    registerUser,
    loginUser,
    approveUser,
    getMe,
    updateProfile,
    getUsers,
    deleteUser,
    getVolunteers,
    getZoneVolunteers,
    sendOtp,
    verifyOtp,
    promoteToTeamLead,
    sendResetOtp,
    verifyResetOtp,
    resetPasswordWithOtp,
    requestPromotion
};
