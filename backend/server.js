require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const seedAdmin = require('./utils/seedAdmin');
const startChatReminderCron = require('./utils/chatReminderCron');

// Connect to database and seed defaults
connectDB().then(() => {
    seedAdmin();
    startChatReminderCron();
});

// Uncaught global exceptions
process.on('uncaughtException', (err) => {
    console.error('UNCAUGHT EXCEPTION! Shutting down...');
    console.error(err.name, err.message, err.stack);
    process.exit(1);
});

process.on('unhandledRejection', (err) => {
    console.error('UNHANDLED REJECTION! Shutting down...');
    console.error(err.name, err.message);
    process.exit(1);
});

const app = express();
const server = http.createServer(app);

// Socket.io setup
const io = new Server(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST']
    }
});

const Message = require('./models/Message');

// Track active user sessions globally (userId string -> Set of socketIDs)
global.userSessions = global.userSessions || new Map();

const broadcastStatus = (io, userId, status) => {
    io.emit('user_status_update', { userId: userId.toString(), status });
};

io.on('connection', (socket) => {
    console.log(`[Socket] Client connected: ${socket.id}`);

    // Global Presence Tracking (Real-Time Online/Offline)
    socket.on('join_personal', (userId) => {
        if (!userId) return;

        const cleanId = userId.toString();
        socket.data.userId = cleanId;
        socket.join(`user_${cleanId}`);

        // Add this session to the user's registry
        if (!global.userSessions.has(cleanId)) {
            global.userSessions.set(cleanId, new Set());
            broadcastStatus(io, cleanId, 'online');
            console.log(`[Presence] User ${cleanId} joined tactical grid`);
        }
        global.userSessions.get(cleanId).add(socket.id);
    });

    socket.on('leave_personal', (userId) => {
        if (!userId) return;
        const cleanId = userId.toString();

        if (global.userSessions.has(cleanId)) {
            const sessions = global.userSessions.get(cleanId);
            sessions.delete(socket.id);
            if (sessions.size === 0) {
                global.userSessions.delete(cleanId);
                broadcastStatus(io, cleanId, 'offline');
                console.log(`[Presence] User ${cleanId} left tactical grid`);
            }
        }
    });

    socket.on('get_online_users', () => {
        if (global.userSessions) {
            socket.emit('online_users_list', Array.from(global.userSessions.keys()));
        }
    });

    // Admin chat room
    socket.on('join_admin_chat', async ({ userId, name, role }) => {
        if (role === 'admin' || role === 'superadmin') {
            socket.join('admin-chat');
            socket.data.name = name;
            socket.data.role = role;
            socket.data.inAdmin = true;

            try {
                // Mark messages in this room as read for this user
                await Message.updateMany(
                    { room: 'admin-chat', readBy: { $ne: userId } },
                    { $addToSet: { readBy: userId } }
                );

                const history = await Message.find({ room: 'admin-chat' }).sort({ timestamp: 1 }).limit(200);
                socket.emit('chat_history', history);
            } catch (err) {
                console.error('Error fetching admin chat database history:', err);
            }

            socket.to('admin-chat').emit('admin_chat_message', {
                type: 'system',
                text: `${name} joined the channel`,
                timestamp: new Date().toISOString()
            });
        }
    });

    socket.on('admin_chat_send', async (msg) => {
        const payload = {
            ...msg,
            room: 'admin-chat',
            type: 'message',
            timestamp: new Date(),
            readBy: [msg.senderId]
        };
        try {
            const savedMsg = await Message.create(payload);
            io.to('admin-chat').emit('admin_chat_message', savedMsg);
        } catch (err) {
            console.error('Error saving admin message to database:', err);
        }
    });

    // Volunteer/Squad chat room
    socket.on('join_volunteer_chat', async ({ userId, name, role, squadId }) => {
        const room = squadId ? `squad_${squadId}` : 'volunteer-chat';
        socket.join(room);
        socket.data.name = name;
        socket.data.role = role;
        socket.data.squadRoom = room;
        socket.data.inVolunteer = true;

        try {
            // Mark messages in this room as read for this user
            await Message.updateMany(
                { room, readBy: { $ne: userId } },
                { $addToSet: { readBy: userId } }
            );

            const history = await Message.find({ room }).sort({ timestamp: 1 }).limit(200);
            socket.emit('volunteer_chat_history', history);
        } catch (err) {
            console.error('Error fetching volunteer chat history:', err);
        }
    });

    socket.on('volunteer_chat_send', async (data) => {
        const room = data.squadId ? `squad_${data.squadId}` : 'volunteer-chat';
        const payload = {
            ...data,
            room,
            type: 'message',
            timestamp: new Date(),
            readBy: [data.senderId]
        };
        try {
            const savedMsg = await Message.create(payload);
            io.to(room).emit('volunteer_chat_message', savedMsg);
        } catch (err) {
            console.error('Error saving volunteer message:', err);
        }
    });

    // Command Chat (Admins & Team Leads Only)
    socket.on('join_command_chat', async ({ userId, name, role }) => {
        console.log(`[CommandChat] Join attempt: ${name} (${role})`);
        if (!['admin', 'superadmin', 'team_lead'].includes(role)) {
            console.log(`[CommandChat] Join DENIED: Invalid role ${role}`);
            return;
        }

        socket.join('command-chat');
        socket.data.name = name;
        socket.data.role = role;
        console.log(`[CommandChat] User joined room: ${name}`);

        try {
            // Mark messages in this room as read for this user
            await Message.updateMany(
                { room: 'command-chat', readBy: { $ne: userId } },
                { $addToSet: { readBy: userId } }
            );

            const history = await Message.find({ room: 'command-chat' }).sort({ timestamp: 1 }).limit(200);
            socket.emit('command_chat_history', history);
        } catch (err) {
            console.error('Error fetching command chat history:', err);
        }
    });

    socket.on('command_chat_send', async (data) => {
        console.log(`[CommandChat] Message received from ${data.senderName}: ${data.text}`);
        if (!['admin', 'superadmin', 'team_lead'].includes(data.senderRole)) {
            console.log(`[CommandChat] Message REJECTED: Invalid role ${data.senderRole}`);
            return;
        }

        const payload = {
            ...data,
            room: 'command-chat',
            type: 'message',
            timestamp: new Date(),
            readBy: [data.senderId]
        };
        try {
            const savedMsg = await Message.create(payload);
            console.log(`[CommandChat] Message SAVED and BROADCASTING to command-chat`);
            io.to('command-chat').emit('command_chat_message', savedMsg);
        } catch (err) {
            console.error('Error saving command message:', err);
        }
    });

    socket.on('disconnect', () => {
        const cleanId = socket.data?.userId;
        if (cleanId && global.userSessions.has(cleanId)) {
            const sessions = global.userSessions.get(cleanId);
            sessions.delete(socket.id);
            if (sessions.size === 0) {
                global.userSessions.delete(cleanId);
                broadcastStatus(io, cleanId, 'offline');
                console.log(`[Presence] User ${cleanId} dropped from tactical grid`);
            }
        }

        if (socket.data?.name) {
            if (socket.data.inAdmin) {
                socket.to('admin-chat').emit('admin_chat_message', {
                    type: 'system',
                    text: `${socket.data.name} left the channel`,
                    timestamp: new Date().toISOString()
                });
            }
            if (socket.data.inVolunteer) {
                socket.to('volunteer-chat').emit('volunteer_chat_message', {
                    type: 'system',
                    text: `${socket.data.name} left the channel`,
                    timestamp: new Date().toISOString()
                });
            }
        }
        console.log(`[Socket] Client disconnected: ${socket.id}`);
    });
});

// Make io accessible in controllers via app.locals
app.locals.io = io;

// Middleware
app.use(helmet({ crossOriginResourcePolicy: false })); // Configure slightly relaxed helmet for image uploads
app.use(compression()); // Gzip payload compression
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(cors());

// Global Rate Limiting to prevent Server Overload/DDoS
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes window
    max: 1000, // limit each IP to 1000 requests per windowMs
    message: 'Too many requests from this IP, please try again later.',
    standardHeaders: true,
    legacyHeaders: false,
});
app.use('/api', limiter);

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/complaints', require('./routes/complaintRoutes'));
app.use('/api/contributions', require('./routes/contributionRoutes'));
app.use('/api/stats', require('./routes/statsRoutes'));
app.use('/api/settings', require('./routes/settingsRoutes'));
app.use('/api/squads', require('./routes/squadRoutes'));

// Make uploads folder static
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
