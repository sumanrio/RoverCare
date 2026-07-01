require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const promote = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        const volunteers = await User.find({ role: 'volunteer', approved: true }).limit(20);
        if (volunteers.length === 0) {
            console.log('No volunteers found.');
            process.exit();
        }
        const ids = volunteers.map(v => v._id);
        await User.updateMany({ _id: { $in: ids } }, { $set: { role: 'team_lead' } });
        console.log(`Promoted ${volunteers.length} volunteers to team_lead.`);
        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};
promote();
