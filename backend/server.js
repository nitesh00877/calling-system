require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');
const { exec } = require('child_process');

const routes = require('./src/routes/index');
const setupSocket = require('./src/socket/index');
const sipService = require('./src/services/sipService');

const app = express();
const server = http.createServer(app);

// ✅ NUMBER FORMAT FUNCTION
const formatNumber = (number) => {
  number = number.replace(/\D/g, '');

  if (number.startsWith('0')) return number;

  if (number.length === 10) return '0' + number;

  if (number.startsWith('91') && number.length === 12) {
    return '0' + number.slice(2);
  }

  return number;
};

// ✅ SOCKET.IO CONFIG (improved stability)
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || '*', // ✅ FIX
    methods: ['GET', 'POST'],
    credentials: true,
  },
  transports: ['websocket', 'polling'],
});

// Make io accessible in routes
app.set('io', io);

// ==================== MIDDLEWARE ====================
app.use(helmet({ contentSecurityPolicy: false }));

app.use(cors({
  origin: process.env.FRONTEND_URL || '*', // ✅ FIX
  credentials: true,
}));

app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ==================== RATE LIMIT ====================
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  message: { error: 'Too many requests, please try again later.' },
});
app.use('/api/', limiter);

const authLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  message: { error: 'Too many login attempts' },
});
app.use('/api/auth/login', authLimiter);

// ==================== AI ROUTE ====================
app.get("/ai-route", (req, res) => {
  const caller = req.query.caller || "";
  const did = req.query.did || "";

  console.log("📞 Incoming Call:", caller, did);

  let route = "user/1000";

  if (caller.startsWith("91")) {
    route = "user/1000";
  }

  if (did === "support") {
    route = "user/1001";
  }

  console.log("🎯 Routing Call To:", route);

  return res.send(route);
});

// ==================== ROUTES ====================
app.use('/api', routes);

// ==================== OUTBOUND CALL API ====================
app.get('/call', (req, res) => {
  let number = req.query.number;

  if (!number) {
    return res.status(400).json({ error: 'Number is required' });
  }

  number = formatNumber(number);

  console.log("📞 Final Dial Number:", number);

  // ✅ SECURITY FIX: escape number (basic protection)
  if (!/^[0-9]+$/.test(number)) {
    return res.status(400).json({ error: 'Invalid number format' });
  }

  const cmd = `ssh -i "C:\\Users\\nitesh\\Downloads\\Ai-Calling.pem" ubuntu@13.126.118.174 "sudo /usr/bin/fs_cli -x \\"originate sofia/gateway/tata/${number} 1000 XML default\\""`;

  exec(cmd, (err, stdout, stderr) => {
    if (err) {
      console.error("❌ Call Error:", err);
      console.error("stderr:", stderr);
      return res.status(500).json({ error: 'Call failed', details: stderr });
    }

    console.log("✅ Call Initiated:", stdout);
    res.json({ message: 'Calling...', number });
  });
});

// ==================== HEALTH ====================
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
  });
});

// ==================== SOCKET ====================
setupSocket(io);

// ==================== ERROR HANDLING ====================
app.use((err, req, res, next) => {
  console.error('[Error]', err.stack);
  if (err.name === 'MulterError') return res.status(400).json({ error: err.message });
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ==================== START SERVER ====================
const PORT = process.env.PORT || 5000;

server.listen(PORT, async () => {
  console.log(`\n🚀 Telephony CRM Backend running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 API: http://localhost:${PORT}/api`);
  console.log(`❤️  Health: http://localhost:${PORT}/health`);
  console.log(`🤖 AI Route: http://localhost:${PORT}/ai-route`);
  console.log(`📞 Call API: http://localhost:${PORT}/call?number=XXXXXXXXXX\n`);

  try {
    await sipService.connect();
    console.log("✅ SIP Service Connected");
  } catch (err) {
    console.error("❌ SIP Service Failed:", err);
  }
});

module.exports = { app, server, io };