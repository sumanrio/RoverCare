const mongoose = require('mongoose');

const contributionSchema = new mongoose.Schema({
    donorName: {
        type: String,
        required: true
    },
    amount: {
        type: Number,
        required: true
    },
    paymentMethod: {
        type: String,
        default: 'UPI'
    },
    transactionId: {
        type: String,
        required: false
    },
    date: {
        type: Date,
        default: Date.now
    }
}, { timestamps: true });

module.exports = mongoose.model('Contribution', contributionSchema);
