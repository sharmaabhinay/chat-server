const socketIO = require('socket.io');
const jwt = require('jsonwebtoken');

const configureSocket = (server) => {
    const io = socketIO(server, {
        cors: {
            origin: process.env.CLIENT_URL || 'http://localhost:3000',
            methods: ['GET', 'POST'],
            credentials: true,
        },
    });

    // Middleware for authentication
    io.use((socket, next) => {
        const token = socket.handshake.auth.token;
        
        if (!token) {
            return next(new Error('Authentication error'));
        }

        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            socket.userId = decoded.id;
            next();
        } catch (error) {
            next(new Error('Invalid token'));
        }
    });

    // Connection event
    io.on('connection', (socket) => {
        console.log(`User connected: ${socket.userId}`);

        // Join user to personal room
        socket.join(`user_${socket.userId}`);

        // Disconnect event
        socket.on('disconnect', () => {
            console.log(`User disconnected: ${socket.userId}`);
        });

        // Handle custom events here
        socket.on('message', (data) => {
            io.to(`user_${data.receiverId}`).emit('message', data);
        });
    });

    return io;
};

module.exports = configureSocket;