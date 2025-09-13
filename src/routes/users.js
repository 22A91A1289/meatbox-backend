const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { pool } = require('../config/database');

const router = express.Router();

// All user routes require authentication
router.use(authenticateToken);

// Get user profile
router.get('/profile', async (req, res) => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      'SELECT id, full_name, email, phone, address, gender, created_at FROM meatbox.users WHERE id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching profile',
    });
  } finally {
    client.release();
  }
});

// Update user profile
router.patch('/profile', async (req, res) => {
  const client = await pool.connect();
  try {
    const { full_name, address, gender } = req.body;
    
    const result = await client.query(
      `UPDATE meatbox.users 
       SET full_name = COALESCE($1, full_name),
           address = COALESCE($2, address),
           gender = COALESCE($3, gender),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4 
       RETURNING id, full_name, email, phone, address, gender`,
      [full_name, address, gender, req.user.id]
    );

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating profile',
    });
  } finally {
    client.release();
  }
});

module.exports = router;
