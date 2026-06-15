const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');
const mailService = require('../services/mailService');

// Create a new agent or supervisor (Admin Only)
exports.createUser = async (req, res) => {
  try {
    const { name, email, role, extension, password } = req.body;
    const companyId = req.user.company_id; // Restrict to admin's company!

    // Input Validation
    if (!name || !email || !role || !extension || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (!['admin', 'supervisor', 'agent'].includes(role.toLowerCase())) {
      return res.status(400).json({ error: 'Invalid user role specified' });
    }

    // Check if user already exists
    const userCheck = await db.query(
      'SELECT id FROM users WHERE email = $1',
      [email.toLowerCase()]
    );
    if (userCheck.rows[0]) {
      return res.status(400).json({ error: 'A user with this email address already exists' });
    }

    // Check if extension is already taken in the same company
    const extCheck = await db.query(
      'SELECT id FROM users WHERE company_id = $1 AND extension = $2',
      [companyId, extension]
    );
    if (extCheck.rows[0]) {
      return res.status(400).json({ error: 'This extension is already assigned to another user' });
    }

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Generate secure unique verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');

    // Generate secure unique ID in backend
    const id = uuidv4();

    // Insert user as unverified and inactive
    const insertQuery = `
      INSERT INTO users (
        id, company_id, name, email, password_hash, plain_password, role, extension, 
        is_active, is_verified, verification_token
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, false, false, $9)
    `;
    await db.query(insertQuery, [
      id,
      companyId,
      name,
      email.toLowerCase(),
      passwordHash,
      password,
      role.toLowerCase(),
      extension,
      verificationToken
    ]);

    const selectResult = await db.query(
      'SELECT id, name, email, role, extension, plain_password FROM users WHERE id = $1',
      [id]
    );
    const newUser = selectResult.rows[0];

    // Trigger email verification
    try {
      await mailService.sendVerificationEmail(newUser.email, newUser.name, verificationToken);
    } catch (mailErr) {
      console.error('⚠️ [UserController] User created, but failed to send verification email:', mailErr);
      // Still return success but with warning about email failure
      return res.status(201).json({
        message: 'User created successfully, but there was an error sending the activation email. Please contact your system administrator.',
        user: newUser
      });
    }

    res.status(201).json({
      message: 'User created successfully! An activation link has been sent to their email address.',
      user: newUser
    });
  } catch (err) {
    console.error('[UserController] createUser error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get all users in the same company (Admin Only)
exports.getUsers = async (req, res) => {
  try {
    const companyId = req.user.company_id; // Restrict to admin's company!

    const result = await db.query(
      `SELECT id, name, email, role, extension, plain_password, is_active, is_verified, created_at, last_login 
       FROM users 
       WHERE company_id = $1 
       ORDER BY created_at DESC`,
      [companyId]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('[UserController] getUsers error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Delete a user (Admin Only)
exports.deleteUser = async (req, res) => {
  try {
    const userIdToDelete = req.params.id;
    const companyId = req.user.company_id;

    // Prevent admin from deleting themselves
    if (userIdToDelete === req.user.id) {
      return res.status(400).json({ error: 'You cannot delete your own admin account' });
    }

    // Check if user exists
    const checkRes = await db.query(
      'SELECT id FROM users WHERE id = $1 AND company_id = $2',
      [userIdToDelete, companyId]
    );

    if (checkRes.rowCount === 0) {
      return res.status(404).json({ error: 'User not found in your company' });
    }

    // Delete the user from the company
    await db.query(
      'DELETE FROM users WHERE id = $1 AND company_id = $2',
      [userIdToDelete, companyId]
    );

    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    console.error('[UserController] deleteUser error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};