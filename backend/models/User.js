const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ['admin', 'volunteer', 'superadmin', 'team_lead'],
        default: 'volunteer'
    },
    district: {
        type: String,
        default: 'Unassigned'
    },
    localBody: {
        type: String,
        default: 'Unassigned'
    },
    zone: {
        type: String,
        default: 'Unassigned'
    },
    ward: {
        type: String,
        default: 'Unassigned'
    },
    area: {
        type: String,
        default: 'Unassigned'
    },
    phone: {
        type: String,
        default: ''
    },
    profilePic: {
        type: String,
        default: ''
    },
    approved: {
        type: Boolean,
        default: false // Volunteers need admin approval
    },
    promotionRequested: {
        type: Boolean,
        default: false // Volunteer asked to be promoted to team_lead
    },
    // Gamification & Stats
    rescuesCount: {
        type: Number,
        default: 0
    },
    points: {
        type: Number,
        default: 0
    },
    badges: [{
        type: String, // 'Scout', 'Guardian', 'Legend', 'Fast Responder', etc.
    }]
}, { timestamps: true });

// Match user entered password to hashed password in database
userSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

// Encrypt password using bcrypt
userSchema.pre('save', async function () {
    if (!this.isModified('password')) {
        return;
    }
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});
// Performance Indexes
userSchema.index({ role: 1 });
userSchema.index({ approved: 1 });
userSchema.index({ district: 1, localBody: 1 });
userSchema.index({ zone: 1 });
userSchema.index({ ward: 1 });
userSchema.index({ area: 1 });
userSchema.index({ rescuesCount: -1 }); // For leaderboard speed

module.exports = mongoose.model('User', userSchema);
