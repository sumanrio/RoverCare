const mongoose = require('mongoose');

const squadSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true
    },
    zone: {
        type: String,
        required: true
    },
    coveredWards: [{
        type: String
    }],
    coveredZones: [{
        type: String
    }],
    leader: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    members: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    activeMissions: {
        type: Number,
        default: 0
    },
    totalRescues: {
        type: Number,
        default: 0
    }
}, { timestamps: true });

// Index for faster zone-based queries
squadSchema.index({ zone: 1 });

module.exports = mongoose.model('Squad', squadSchema);
