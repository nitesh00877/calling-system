const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');
const db = require('../config/database');
const mailService = require('../services/mailService');

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const result = await db.query(
      `SELECT u.*, c.name as company_name, c.wallet_balance, c.per_minute_rate, c.plan
       FROM users u JOIN companies c ON u.company_id = c.id
       WHERE u.email = $1`,
      [email.toLowerCase()]
    );
    const user = result.rows[0];
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) return res.status(401).json({ error: 'Invalid credentials' });

    // Premium status checks
    if (!user.is_verified) {
      return res.status(401).json({ error: 'Please verify your email address to activate your account.' });
    }

    if (!user.is_active) {
      return res.status(401).json({ error: 'Your account has been deactivated. Please contact your system administrator.' });
    }

    await db.query('UPDATE users SET last_login = NOW() WHERE id = $1', [user.id]);

    const token = jwt.sign({ userId: user.id, companyId: user.company_id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        extension: user.extension,
        companyId: user.company_id,
        companyName: user.company_name,
        walletBalance: user.wallet_balance,
        plan: user.plan,
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.register = async (req, res) => {
  const client = await db.getClient();
  try {
    const { 
      role = 'admin',
      // Admin fields
      companyName, companyEmail, companyPhone, adminName, adminEmail, adminPassword,
      // Agent fields
      companyId, name, email, password, extension 
    } = req.body;

    await client.query('BEGIN');

    if (role === 'admin') {
      if (!companyName || !companyEmail || !companyPhone || !adminName || !adminEmail || !adminPassword) {
        return res.status(400).json({ error: 'All fields are required' });
      }

      const existingCompany = await client.query('SELECT id FROM companies WHERE email = $1', [companyEmail.toLowerCase()]);
      if (existingCompany.rows[0]) return res.status(400).json({ error: 'Company email already registered' });

      const existingUser = await client.query('SELECT id FROM users WHERE email = $1', [adminEmail.toLowerCase()]);
      if (existingUser.rows[0]) return res.status(400).json({ error: 'Admin email already registered' });

      const generatedCompanyId = uuidv4();
      await client.query(
        'INSERT INTO companies (id, name, email, phone) VALUES ($1, $2, $3, $4)',
        [generatedCompanyId, companyName, companyEmail.toLowerCase(), companyPhone]
      );

      const hash = await bcrypt.hash(adminPassword, 10);
      const verificationToken = crypto.randomBytes(32).toString('hex');
      const userId = uuidv4();

      await client.query(
        'INSERT INTO users (id, company_id, name, email, password_hash, plain_password, role, extension, is_verified, is_active, verification_token) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, false, false, $9)',
        [userId, generatedCompanyId, adminName, adminEmail.toLowerCase(), hash, adminPassword, 'admin', '1001', verificationToken]
      );

      await mailService.sendVerificationEmail(adminEmail.toLowerCase(), adminName, verificationToken);

      await client.query('COMMIT');
      res.status(201).json({ message: 'Company and Admin created successfully! A verification email has been sent.' });
    } else if (role === 'agent') {
      if (!companyId || !name || !email || !password || !extension) {
        return res.status(400).json({ error: 'All fields are required' });
      }

      const companyCheck = await client.query('SELECT id FROM companies WHERE id = $1 AND is_active = true', [companyId]);
      if (!companyCheck.rows[0]) return res.status(400).json({ error: 'Selected company does not exist or is inactive' });

      const existingUser = await client.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
      if (existingUser.rows[0]) return res.status(400).json({ error: 'Email already registered' });

      const extCheck = await client.query('SELECT id FROM users WHERE company_id = $1 AND extension = $2', [companyId, extension]);
      if (extCheck.rows[0]) return res.status(400).json({ error: 'This extension is already assigned in the selected company' });

      const hash = await bcrypt.hash(password, 10);
      const verificationToken = crypto.randomBytes(32).toString('hex');
      const userId = uuidv4();

      await client.query(
        'INSERT INTO users (id, company_id, name, email, password_hash, plain_password, role, extension, is_verified, is_active, verification_token) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, false, false, $9)',
        [userId, companyId, name, email.toLowerCase(), hash, password, 'agent', extension, verificationToken]
      );

      await mailService.sendVerificationEmail(email.toLowerCase(), name, verificationToken);

      await client.query('COMMIT');
      res.status(201).json({ message: 'Agent created successfully! A verification email has been sent.' });
    } else {
      return res.status(400).json({ error: 'Invalid signup role specified' });
    }
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Register error:', err);
    res.status(500).json({ error: 'Server error' });
  } finally {
    client.release();
  }
};

exports.getProfile = async (req, res) => {
  res.json({
    id: req.user.id,
    name: req.user.name,
    email: req.user.email,
    role: req.user.role,
    extension: req.user.extension,
    companyId: req.user.company_id,
    companyName: req.user.company_name,
    walletBalance: req.user.wallet_balance,
    plan: req.user.plan,
  });
};

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const result = await db.query('SELECT password_hash FROM users WHERE id = $1', [req.userId]);
    const valid = await bcrypt.compare(currentPassword, result.rows[0].password_hash);
    if (!valid) return res.status(400).json({ error: 'Current password is incorrect' });

    const hash = await bcrypt.hash(newPassword, 10);
    await db.query('UPDATE users SET password_hash = $1, plain_password = $2 WHERE id = $3', [hash, newPassword, req.userId]);
    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Verify User Email
exports.verifyEmail = async (req, res) => {
  try {
    const { token, email } = req.query;

    if (!token || !email) {
      return res.status(400).json({ error: 'Verification token and email are required' });
    }

    const result = await db.query(
      'SELECT id, is_verified FROM users WHERE email = $1 AND verification_token = $2',
      [email.toLowerCase(), token]
    );

    const user = result.rows[0];

    if (!user) {
      return res.status(400).json({ error: 'The verification link is invalid or has expired.' });
    }

    if (user.is_verified) {
      return res.json({ message: 'This email is already verified. You can log in.' });
    }

    // Activate the user
    await db.query(
      'UPDATE users SET is_verified = true, is_active = true, verification_token = null WHERE id = $1',
      [user.id]
    );

    res.json({ message: 'Your email has been verified successfully! Your account is now active and ready to log in.' });
  } catch (err) {
    console.error('Email verification error:', err);
    res.status(500).json({ error: 'Server error during verification' });
  }
};

// Fetch Active Companies (Public list for dropdown)
exports.getCompanies = async (req, res) => {
  try {
    const result = await db.query(
      'SELECT id, name FROM companies WHERE is_active = true ORDER BY name ASC'
    );
    res.json(result.rows);
  } catch (err) {
    console.error('getCompanies error:', err);
    res.status(500).json({ error: 'Server error fetching companies list' });
  }
};
