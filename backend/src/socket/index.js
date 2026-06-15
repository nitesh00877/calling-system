const jwt = require('jsonwebtoken');
const db = require('../config/database');

module.exports = (io) => {
  // Auth middleware for Socket.io
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.query.token;
      if (!token) return next(new Error('Authentication required'));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const result = await db.query(
        'SELECT u.*, c.name as company_name FROM users u JOIN companies c ON u.company_id = c.id WHERE u.id = $1',
        [decoded.userId]
      );
      if (!result.rows[0]) return next(new Error('User not found'));
      socket.user = result.rows[0];
      socket.companyId = result.rows[0].company_id;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const companyRoom = `company:${socket.companyId}`;
    socket.join(companyRoom);
    console.log(`[Socket] User ${socket.user.name} connected (${socket.id})`);

    // Update user online status
    db.query('UPDATE users SET last_login = NOW() WHERE id = $1', [socket.user.id]).catch(console.error);

    // Join personal room
    socket.join(`user:${socket.user.id}`);

    socket.on('disconnect', () => {
      console.log(`[Socket] User ${socket.user.name} disconnected`);
    });

    // Agent status updates
    socket.on('agent:status', (data) => {
      socket.to(companyRoom).emit('agent:status_update', {
        userId: socket.user.id,
        name: socket.user.name,
        ...data
      });
    });

    // Live call events (from softphone)
    socket.on('call:started', (data) => {
      socket.to(companyRoom).emit('live_call:started', { userId: socket.user.id, ...data });
    });

    socket.on('call:ended', (data) => {
      socket.to(companyRoom).emit('live_call:ended', { userId: socket.user.id, ...data });
    });

    // Ping
    socket.on('ping', () => socket.emit('pong', { time: Date.now() }));
  });
};
