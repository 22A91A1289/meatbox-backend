// src/controllers/auth.js
const { pool } = require('../config/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const EmailService = require('../services/EmailService');

const register = async (req, res) => {
  const client = await pool.connect();
  try {
    const { email, phone, password, full_name, address, gender } = req.body;

    // Validation
    if (!email || !phone || !password || !full_name) {
      return res.status(400).json({
        success: false,
        message: 'Email, phone, password, and full name are required'
      });
    }

    // Check if user already exists
    const existingUser = await client.query(
      'SELECT id FROM meatbox.users WHERE email = $1 OR phone = $2',
      [email, phone]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'User with this email or phone already exists'
      });
    }

    // Hash password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Insert user
    const result = await client.query(
      `INSERT INTO meatbox.users (email, phone, password_hash, full_name, address, gender, is_verified, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       RETURNING id, email, phone, full_name, address, gender, is_verified, created_at`,
      [email, phone, passwordHash, full_name, address || null, gender || null, false]
    );

    const user = result.rows[0];

    // Generate 6-digit OTP for email verification
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now

    // Store OTP in database
    await client.query(
      'INSERT INTO meatbox.otp_verifications (user_id, email, otp, type, expires_at, created_at) VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)',
      [user.id, email, otp, 'email_verification', otpExpiry]
    );

    // Send OTP email
    const emailResult = await EmailService.sendOTP(email, otp, 'email_verification');

    if (!emailResult.success) {
      console.error('Failed to send verification OTP:', emailResult.error);
      // Don't fail registration, just log the error
    }

    // Send welcome email
    await EmailService.sendWelcomeEmail(email, user.full_name);

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

    res.status(201).json({
      success: true,
      message: 'User registered successfully. Please check your email for verification OTP.',
      data: {
        user: {
          id: user.id,
          email: user.email,
          phone: user.phone,
          full_name: user.full_name,
          address: user.address,
          gender: user.gender,
          is_verified: user.is_verified,
          created_at: user.created_at
        },
        token,
        emailSent: emailResult.success,
        requiresVerification: true
      }
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Error registering user'
    });
  } finally {
    client.release();
  }
};

const login = async (req, res) => {
  const client = await pool.connect();
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    // Find user
    const result = await client.query(
      'SELECT id, email, phone, full_name, password_hash, address, gender, is_verified, created_at FROM meatbox.users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    const user = result.rows[0];

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user.id,
          email: user.email,
          phone: user.phone,
          full_name: user.full_name,
          address: user.address,
          gender: user.gender,
          is_verified: user.is_verified,
          created_at: user.created_at
        },
        token
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Error during login'
    });
  } finally {
    client.release();
  }
};

const refreshToken = async (req, res) => {
  res.json({
    success: true,
    message: 'Refresh token endpoint working'
  });
};

const sendPasswordResetOTP = async (req, res) => {
  const client = await pool.connect();
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    // Check if user exists
    const userResult = await client.query(
      'SELECT id, email, full_name FROM meatbox.users WHERE email = $1',
      [email]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found with this email'
      });
    }

    const user = userResult.rows[0];

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now

    // Store OTP in database
    await client.query(
      'INSERT INTO meatbox.otp_verifications (user_id, email, otp, type, expires_at, created_at) VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)',
      [user.id, email, otp, 'password_reset', otpExpiry]
    );

    // Send OTP email
    const emailResult = await EmailService.sendOTP(email, otp, 'password_reset');

    if (!emailResult.success) {
      console.error('Failed to send OTP email:', emailResult.error);
      return res.status(500).json({
        success: false,
        message: 'Failed to send OTP email'
      });
    }

    res.json({
      success: true,
      message: 'OTP sent successfully to your email',
      data: {
        email: email,
        expiresIn: '10 minutes'
      }
    });

  } catch (error) {
    console.error('Error in sendPasswordResetOTP:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  } finally {
    client.release();
  }
};

const verifyOTPAndResetPassword = async (req, res) => {
  const client = await pool.connect();
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Email, OTP, and new password are required'
      });
    }

    // Verify OTP
    const otpResult = await client.query(
      `SELECT id, user_id, expires_at FROM meatbox.otp_verifications 
       WHERE email = $1 AND otp = $2 AND type = 'password_reset' AND used = false
       ORDER BY created_at DESC LIMIT 1`,
      [email, otp]
    );

    if (otpResult.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP'
      });
    }

    const otpRecord = otpResult.rows[0];

    // Check if OTP is expired
    if (new Date() > new Date(otpRecord.expires_at)) {
      return res.status(400).json({
        success: false,
        message: 'OTP has expired'
      });
    }

    // Hash new password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(newPassword, saltRounds);

    // Update user password
    await client.query(
      'UPDATE meatbox.users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [passwordHash, otpRecord.user_id]
    );

    // Mark OTP as used
    await client.query(
      'UPDATE meatbox.otp_verifications SET used = true WHERE id = $1',
      [otpRecord.id]
    );

    res.json({
      success: true,
      message: 'Password reset successfully'
    });

  } catch (error) {
    console.error('Error in verifyOTPAndResetPassword:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  } finally {
    client.release();
  }
};

const verifyEmailOTP = async (req, res) => {
  const client = await pool.connect();
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Email and OTP are required'
      });
    }

    // Verify OTP
    const otpResult = await client.query(
      `SELECT id, user_id, expires_at FROM meatbox.otp_verifications 
       WHERE email = $1 AND otp = $2 AND type = 'email_verification' AND used = false
       ORDER BY created_at DESC LIMIT 1`,
      [email, otp]
    );

    if (otpResult.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP'
      });
    }

    const otpRecord = otpResult.rows[0];

    // Check if OTP is expired
    if (new Date() > new Date(otpRecord.expires_at)) {
      return res.status(400).json({
        success: false,
        message: 'OTP has expired'
      });
    }

    // Update user as verified
    await client.query(
      'UPDATE meatbox.users SET is_verified = true, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
      [otpRecord.user_id]
    );

    // Mark OTP as used
    await client.query(
      'UPDATE meatbox.otp_verifications SET used = true WHERE id = $1',
      [otpRecord.id]
    );

    res.json({
      success: true,
      message: 'Email verified successfully'
    });

  } catch (error) {
    console.error('Error in verifyEmailOTP:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  } finally {
    client.release();
  }
};

const testEmail = async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required for testing'
      });
    }

    // Test email connection
    const connectionTest = await EmailService.testConnection();
    
    if (!connectionTest.success) {
      return res.status(500).json({
        success: false,
        message: 'Email service not available',
        error: connectionTest.error
      });
    }

    // Send test OTP
    const testOTP = '123456';
    const emailResult = await EmailService.sendOTP(email, testOTP, 'password_reset');

    if (emailResult.success) {
      res.json({
        success: true,
        message: 'Test email sent successfully',
        data: {
          messageId: emailResult.messageId,
          email: email
        }
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send test email',
        error: emailResult.error
      });
    }

  } catch (error) {
    console.error('Error in testEmail:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

module.exports = {
  register,
  login,
  refreshToken,
  sendPasswordResetOTP,
  verifyOTPAndResetPassword,
  verifyEmailOTP,
  testEmail
};
