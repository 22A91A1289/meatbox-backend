const { pool } = require('../config/database');

// Get user profile
const getUserProfile = async (req, res) => {
  const client = await pool.connect();
  try {
    const userId = req.user.id;
    
    const result = await client.query(
      'SELECT id, email, phone, full_name, address, gender, is_verified, created_at, updated_at FROM meatbox.users WHERE id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const user = result.rows[0];

    res.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        full_name: user.full_name,
        address: user.address,
        gender: user.gender,
        is_verified: user.is_verified,
        created_at: user.created_at,
        updated_at: user.updated_at
      }
    });

  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching user profile'
    });
  } finally {
    client.release();
  }
};

// Update user profile
const updateUserProfile = async (req, res) => {
  const client = await pool.connect();
  try {
    const userId = req.user.id;
    const { full_name, address, gender, phone } = req.body;

    // Build dynamic update query
    const updates = [];
    const values = [];
    let paramCount = 0;

    if (full_name !== undefined) {
      paramCount++;
      updates.push(`full_name = $${paramCount}`);
      values.push(full_name);
    }

    if (address !== undefined) {
      paramCount++;
      updates.push(`address = $${paramCount}`);
      values.push(address);
    }

    if (gender !== undefined) {
      paramCount++;
      updates.push(`gender = $${paramCount}`);
      values.push(gender);
    }

    if (phone !== undefined) {
      paramCount++;
      updates.push(`phone = $${paramCount}`);
      values.push(phone);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    // Add updated_at and user_id
    paramCount++;
    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    paramCount++;
    values.push(userId);

    const query = `UPDATE meatbox.users SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING id, email, phone, full_name, address, gender, is_verified, created_at, updated_at`;

    const result = await client.query(query, values);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const user = result.rows[0];

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        full_name: user.full_name,
        address: user.address,
        gender: user.gender,
        is_verified: user.is_verified,
        created_at: user.created_at,
        updated_at: user.updated_at
      }
    });

  } catch (error) {
    console.error('Update user profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating user profile'
    });
  } finally {
    client.release();
  }
};

module.exports = {
  getUserProfile,
  updateUserProfile
};
