const fs = require('fs');
const path = require('path');

// Helper to clean ward strings
const cleanWard = (w) => w.toString().replace(/\(.*\)/, '').trim();

const generateData = () => {
    // 1. Get raw locations
    // We'll use a simplified version of the keys since we are in a standalone script
    const districts = [
        "Ariyalur", "Chengalpattu", "Chennai", "Coimbatore", "Cuddalore", "Dharmapuri", 
        "Dindigul", "Erode", "Kallakurichi", "Kanchipuram", "Kanyakumari", "Karur", 
        "Krishnagiri", "Madurai", "Mayiladuthurai", "Nagapattinam", "Namakkal", "Nilgiris", 
        "Perambalur", "Pudukkottai", "Ramanathapuram", "Ranipet", "Salem", "Sivaganga", 
        "Tenkasi", "Thanjavur", "Theni", "Thiruvallur", "Thoothukudi", "Tiruchirappalli", 
        "Tirunelveli", "Tirupathur", "Tiruppur", "Tiruvannamalai", "Tiruvarur", "Vellore", 
        "Viluppuram", "Virudhunagar"
    ];

    const teamLeads = [];
    const volunteers = [];
    
    let tlCount = 1;
    let vCount = 1;

    districts.forEach((dist) => {
        // Create 1 Team Lead per District
        const localBody = dist === "Chennai" ? "Greater Chennai Corporation" : `${dist} Municipality`;
        const zone = dist === "Chennai" ? "Zone 1 (Thiruvottiyur)" : "North Sector";
        
        // Define 10 Wards for this TL
        const coveredWards = Array.from({ length: 10 }, (_, i) => `Ward ${i + 1}`);

        teamLeads.push({
            name: `${dist} Team Lead`,
            email: `tl${tlCount}@example.com`,
            password: "password123",
            role: "team_lead",
            approved: true,
            district: dist,
            localBody: localBody,
            zone: zone,
            coveredWards: coveredWards,
            phone: `91000${tlCount.toString().padStart(5, '0')}`
        });

        // Add 100 Volunteers to this Team Lead's wards
        for (let i = 0; i < 100; i++) {
            const wardIndex = Math.floor(i / 10); // 10 vols per ward
            volunteers.push({
                name: `${dist} Volunteer ${i + 1}`,
                email: `v${vCount}@example.com`,
                password: "password123",
                role: "volunteer",
                approved: true,
                district: dist,
                localBody: localBody,
                zone: zone,
                ward: coveredWards[wardIndex],
                phone: `92000${vCount.toString().padStart(5, '0')}`
            });
            vCount++;
        }
        tlCount++;
    });

    const masterData = {
        teamLeads,
        volunteers,
        timestamp: new Date().toISOString(),
        totalLeads: teamLeads.length,
        totalVolunteers: volunteers.length
    };

    fs.writeFileSync(
        path.join(__dirname, '../structured_test_data.json'), 
        JSON.stringify(masterData, null, 2)
    );

    console.log(`✅ Structured Data Generated!`);
    console.log(`👥 Total Team Leads: ${teamLeads.length}`);
    console.log(`👥 Total Volunteers: ${volunteers.length}`);
    console.log(`📍 File: backend/structured_test_data.json`);
};

generateData();
