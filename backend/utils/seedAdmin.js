const User = require('../models/User');

const seedAdmin = async () => {
    try {
        // Seeding Super Admin
        const superAdminExists = await User.findOne({ role: 'superadmin' });
        if (!superAdminExists) {
            await User.create({
                name: 'Master Commander',
                email: 'superadmin@rovercare.com',
                password: 'password123',
                role: 'superadmin',
                approved: true
            });
            console.log('✅ Default Super Admin Created (superadmin@rovercare.com / password123)');
        }

        // Seeding Ops Admin
        const adminExists = await User.findOne({ role: 'admin' });
        if (!adminExists) {
            await User.create({
                name: 'Ops Coordinator',
                email: 'admin@rovercare.com',
                password: 'password123',
                role: 'admin',
                approved: true
            });
            console.log('✅ Default Priority Admin Created (admin@rovercare.com / password123)');
        }

    } catch (error) {
        console.error('Error during automatic database seed:', error);
    }
};

module.exports = seedAdmin;
