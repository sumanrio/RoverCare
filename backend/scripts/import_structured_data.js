const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: '../.env' });
const User = require('../models/User');
const Squad = require('../models/Squad');
const fs = require('fs');
const path = require('path');

const importData = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('🔗 Connected to MongoDB for heavy-duty deployment...');

        const rawData = JSON.parse(fs.readFileSync(path.join(__dirname, '../structured_test_data.json'), 'utf-8'));
        const { teamLeads, volunteers } = rawData;

        console.log(`📦 Loaded: ${teamLeads.length} Team Leads and ${volunteers.length} Volunteers.`);

        // 1. Wipe current tactical grid
        await User.deleteMany({ role: { $ne: 'superadmin' } });
        await Squad.deleteMany({});
        console.log('🧹 Tactical grid cleared.');

        // 2. Batch Hashing & Insertion for Team Leads
        console.log('🛡️ Deploying Team Leads and Squads...');
        const tlSquadMap = {};

        for (const tl of teamLeads) {
            const hashedPassword = await bcrypt.hash(tl.password, 10);
            const user = await User.create({ ...tl, password: hashedPassword });
            
            const squad = await Squad.create({
                name: `${tl.district} Command Hub`,
                zone: tl.zone,
                coveredWards: tl.coveredWards,
                leader: user._id,
                members: [user._id]
            });
            
            tlSquadMap[tl.district] = squad._id;
        }
        console.log('✅ 38 Command Hubs initialized.');

        // 3. Optimized Batch Processing for 3800 Volunteers
        console.log('👤 Deploying 3,800 Volunteers (this will take approx. 2-3 mins)...');
        
        const BATCH_SIZE = 100;
        for (let i = 0; i < volunteers.length; i += BATCH_SIZE) {
            const batch = volunteers.slice(i, i + BATCH_SIZE);
            
            await Promise.all(batch.map(async (vol) => {
                const hashedPassword = await bcrypt.hash(vol.password, 10);
                const user = await User.create({ ...vol, password: hashedPassword });
                
                // Link to district squad
                const squadId = tlSquadMap[vol.district];
                if (squadId) {
                    await Squad.findByIdAndUpdate(squadId, { $push: { members: user._id } });
                }
            }));
            
            process.stdout.write(`\rProgress: ${i + batch.length}/${volunteers.length} Volunteers deployed...`);
        }

        console.log('\n\n🌟 STRATEGIC DEPLOYMENT SUCCESSFUL 🌟');
        process.exit(0);
    } catch (error) {
        console.error('\n❌ DEPLOYMENT FAILED:', error);
        process.exit(1);
    }
};

importData();
