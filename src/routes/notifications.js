const express = require('express');
const {
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  sendManualNotification,
  getNotificationPreferences,
  updateNotificationPreferences
} = require('../controllers/notifications');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// All notification routes require authentication
router.use(authenticateToken);

// Get user notifications
router.get('/', getUserNotifications);

// Mark specific notification as read
router.patch('/:notificationId/read', markNotificationAsRead);

// Mark all notifications as read
router.patch('/read-all', markAllNotificationsAsRead);

// Get notification preferences
router.get('/preferences', getNotificationPreferences);

// Update notification preferences
router.patch('/preferences', updateNotificationPreferences);

// Admin route - send manual notification
router.post('/send', sendManualNotification);

module.exports = router;
