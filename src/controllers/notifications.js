const { pool } = require('../config/database');

// ✅ REMOVED invalid import line

const getUserNotifications = async (req, res) => {
  const client = await pool.connect();
  try {
    const userId = req.user.id;
    const { limit = 20, offset = 0, unread_only = false } = req.query;

    let query = `
      SELECT id, type, title, message, icon, priority, is_read, metadata, created_at
      FROM meatbox.notifications
      WHERE user_id = $1
    `;

    const queryParams = [userId];

    if (unread_only === 'true') {
      query += ` AND is_read = false`;
    }

    query += ` ORDER BY created_at DESC LIMIT $2 OFFSET $3`;
    queryParams.push(parseInt(limit), parseInt(offset));

    const result = await client.query(query, queryParams);

    const unreadResult = await client.query(
      'SELECT COUNT(*) as unread_count FROM meatbox.notifications WHERE user_id = $1 AND is_read = false',
      [userId]
    );

    res.json({
      success: true,
      data: {
        notifications: result.rows,
        unread_count: parseInt(unreadResult.rows[0].unread_count),
        pagination: {
          limit: parseInt(limit),
          offset: parseInt(offset),
          has_more: result.rows.length === parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Notifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching notifications'
    });
  } finally {
    client.release();
  }
};

const markNotificationAsRead = async (req, res) => {
  const client = await pool.connect();
  try {
    const { notificationId } = req.params;
    const userId = req.user.id;

    const result = await client.query(
      `UPDATE meatbox.notifications
       SET is_read = true, read_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [notificationId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    res.json({
      success: true,
      message: 'Marked as read'
    });

  } catch (error) {
    console.error('Mark read error:', error);
    res.status(500).json({
      success: false,
      message: 'Error marking as read'
    });
  } finally {
    client.release();
  }
};

const markAllNotificationsAsRead = async (req, res) => {
  const client = await pool.connect();
  try {
    const userId = req.user.id;

    await client.query(
      `UPDATE meatbox.notifications
       SET is_read = true, read_at = CURRENT_TIMESTAMP
       WHERE user_id = $1 AND is_read = false`,
      [userId]
    );

    res.json({
      success: true,
      message: 'All marked as read'
    });

  } catch (error) {
    console.error('Mark all error:', error);
    res.status(500).json({
      success: false,
      message: 'Error marking all as read'
    });
  } finally {
    client.release();
  }
};

const sendManualNotification = async (req, res) => {
  try {
    const { user_id, title, message, type = 'announcement', priority = 'normal' } = req.body;

    if (!user_id || !title || !message) {
      return res.status(400).json({
        success: false,
        message: 'user_id, title, and message required'
      });
    }

    const notification = { type, title, message, priority, icon: '📢' };

    // Use global functions if available
    if (user_id === 'all') {
      if (global.broadcastNotification) {
        global.broadcastNotification(notification);
      }
    } else {
      if (global.sendNotificationToUser) {
        global.sendNotificationToUser(user_id, notification);
      }
    }

    res.json({
      success: true,
      message: 'Notification sent'
    });

  } catch (error) {
    console.error('Send notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending notification'
    });
  }
};

const getNotificationPreferences = async (req, res) => {
  const client = await pool.connect();
  try {
    const userId = req.user.id;

    let result = await client.query(
      'SELECT * FROM meatbox.notification_preferences WHERE user_id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      result = await client.query(
        `INSERT INTO meatbox.notification_preferences (user_id)
         VALUES ($1) RETURNING *`,
        [userId]
      );
    }

    res.json({
      success: true,
      data: result.rows[0]
    });

  } catch (error) {
    console.error('Get preferences error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching preferences'
    });
  } finally {
    client.release();
  }
};

const updateNotificationPreferences = async (req, res) => {
  const client = await pool.connect();
  try {
    const userId = req.user.id;
    const { order_updates, promotions, system_alerts, push_notifications, email_notifications } = req.body;

    const result = await client.query(
      `UPDATE meatbox.notification_preferences
       SET order_updates = COALESCE($1, order_updates),
           promotions = COALESCE($2, promotions),
           system_alerts = COALESCE($3, system_alerts),
           push_notifications = COALESCE($4, push_notifications),
           email_notifications = COALESCE($5, email_notifications),
           updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $6
       RETURNING *`,
      [order_updates, promotions, system_alerts, push_notifications, email_notifications, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Preferences not found'
      });
    }

    res.json({
      success: true,
      message: 'Preferences updated',
      data: result.rows[0]
    });

  } catch (error) {
    console.error('Update preferences error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating preferences'
    });
  } finally {
    client.release();
  }
};

module.exports = {
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  sendManualNotification,
  getNotificationPreferences,
  updateNotificationPreferences
};
