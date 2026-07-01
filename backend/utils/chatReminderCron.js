const cron = require('node-cron');
const Message = require('../models/Message');
const User = require('../models/User');
const Squad = require('../models/Squad');
const { sendChatReminderEmail } = require('./mailer');

const startChatReminderCron = () => {
    // Run every hour
    cron.schedule('0 * * * *', async () => {
        console.log('[Cron] Checking for unread chat messages (4h delay)...');

        try {
            const fourHoursAgo = new Date(Date.now() - 4 * 60 * 60 * 1000);

            // Find messages older than 4 hours that haven't had a notification sent
            const unreadMessages = await Message.find({
                timestamp: { $lt: fourHoursAgo },
                notificationSent: false,
                type: 'message'
            });

            if (unreadMessages.length === 0) return;

            // Group messages by room to avoid multiple emails for the same room
            const roomMessages = {};
            unreadMessages.forEach(msg => {
                if (!roomMessages[msg.room]) {
                    roomMessages[msg.room] = msg;
                }
            });

            for (const room in roomMessages) {
                const latestMsg = roomMessages[room];
                let targetUserIds = [];

                // Determine target audience for the room
                if (room === 'command-chat') {
                    const users = await User.find({ role: { $in: ['admin', 'superadmin', 'team_lead'] } });
                    targetUserIds = users.map(u => u._id);
                } else if (room.startsWith('squad_')) {
                    const squadId = room.split('_')[1];
                    const squad = await Squad.findById(squadId);
                    if (squad) {
                        targetUserIds = [squad.leader, ...squad.members].filter(id => id !== null);
                    }
                } else if (room === 'admin-chat') {
                    const users = await User.find({ role: { $in: ['admin', 'superadmin'] } });
                    targetUserIds = users.map(u => u._id);
                }

                // Filter out users who have read it and the sender
                const notifiedUsers = [];
                for (const userId of targetUserIds) {
                    if (userId.toString() === latestMsg.senderId?.toString()) continue;

                    // Check if user has read this specific message
                    const msgWithRead = await Message.findById(latestMsg._id);
                    if (msgWithRead.readBy.includes(userId)) continue;

                    const user = await User.findById(userId);
                    if (user && user.email) {
                        await sendChatReminderEmail(user.email, user.name, latestMsg.senderName, room);
                        notifiedUsers.push(user.name);
                    }
                }

                // Mark all messages in this room older than 4 hours as "notification sent"
                await Message.updateMany(
                    { room, timestamp: { $lt: fourHoursAgo } },
                    { notificationSent: true }
                );
            }
        } catch (error) {
            console.error('[Cron Error] Chat reminder failed:', error);
        }
    });
};

module.exports = startChatReminderCron;
