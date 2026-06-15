const jwt = require('jsonwebtoken');
const db = require('../config/database');

const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'Authentication required' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const result = await db.query(
      'SELECT u.*, c.name as company_name, c.wallet_balance, c.per_minute_rate FROM users u JOIN companies c ON u.company_id = c.id WHERE u.id = $1 AND u.is_active = true',
      [decoded.userId]
    );
    if (!result.rows[0]) return res.status(401).json({ error: 'User not found or inactive' });

    req.user = result.rows[0];
    req.userId = decoded.userId;
    req.companyId = result.rows[0].company_id;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }
  next();
};

module.exports = { auth, requireRole };
