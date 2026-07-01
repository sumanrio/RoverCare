const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema({
    location: {
        type: String, // General description or address
        required: true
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
    description: {
        type: String,
        required: true
    },
    condition: {
        type: String,
        enum: ['injured', 'infected', 'abandoned', 'other'],
        required: true
    },
    teamLead: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    imageUrl: {
        type: String,
        required: false // Optional for now, but good to have
    },
    evidenceImageUrl: {
        type: String,
        required: false // Stored for completion
    },
    status: {
        type: String,
        enum: ['Pending', 'In Progress', 'Rescued', 'Treated', 'Resolved / Treated'],
        default: 'Pending'
    },
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    reportedBy: {
        type: String, // Could be 'Anonymous' or user info if we had public auth
        default: 'Anonymous'
    },
    isSpecialCare: {
        type: Boolean,
        default: false
    }
}, { timestamps: true });
// Add indexes for significantly faster query performance under load
complaintSchema.index({ status: 1 });
complaintSchema.index({ assignedTo: 1 });
complaintSchema.index({ teamLead: 1 });
complaintSchema.index({ district: 1, localBody: 1 });
complaintSchema.index({ zone: 1 });
complaintSchema.index({ ward: 1 });
complaintSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Complaint', complaintSchema);
