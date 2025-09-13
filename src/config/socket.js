const socketIo = require('socket.io');

let io;
const connectedUsers = new Map(); // Map userId to socketId
const userNotifications = new Map(); // Store unread notifications per user

const initializeSocket = (server) => {
  io = socketIo(server, {
    cors: {
      origin: ['http://localhost:3000', 'http://192.168.1.100:3000'],
      methods: ['GET', 'POST'],
      credentials: true
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Client connected: ${socket.id}`);

    // Register user for notifications
    socket.on('register_user', (userId) => {
      connectedUsers.set(userId.toString(), socket.id);
      socket.join(`user_${userId}`);
      console.log(`👤 User ${userId} registered for notifications`);
      
      // Send unread notification count
      const unreadCount = getUserUnreadCount(userId);
      socket.emit('unread_count', { count: unreadCount });
    });

    // Mark notification as read
    socket.on('mark_notification_read', (notificationId) => {
      markNotificationAsRead(notificationId);
    });

    // Get user's notifications
    socket.on('get_notifications', async (userId) => {
      const notifications = await getUserNotifications(userId);
      socket.emit('user_notifications', notifications);
    });

    socket.on('disconnect', () => {
      // Remove user from connected users
      for (const [userId, socketId] of connectedUsers.entries()) {
        if (socketId === socket.id) {
          connectedUsers.delete(userId);
          console.log(`👤 User ${userId} disconnected`);
          break;
        }
      }
    });
  });

  return io;
};

// Send notification to specific user
const sendNotificationToUser = (userId, notification) => {
  const userIdStr = userId.toString();
  
  // Store notification in database (we'll create this function)
  storeNotificationInDB(userId, notification);
  
  // Send real-time notification if user is connected
  if (connectedUsers.has(userIdStr)) {
    io.to(`user_${userId}`).emit('notification', {
      ...notification,
      timestamp: new Date().toISOString()
    });
    
    // Update unread count
    const unreadCount = getUserUnreadCount(userId);
    io.to(`user_${userId}`).emit('unread_count', { count: unreadCount });
    
    console.log(`🔔 Notification sent to user ${userId}:`, notification.title);
  } else {
    console.log(`📱 User ${userId} offline - notification stored for later`);
  }
};

// Broadcast notification to all users
const broadcastNotification = (notification) => {
  io.emit('broadcast_notification', {
    ...notification,
    timestamp: new Date().toISOString()
  });
  console.log(`📢 Broadcast notification sent:`, notification.title);
};

// Enhanced order update notification
const emitOrderUpdate = (orderId, updateData) => {
  if (io) {
    const userId = updateData.userId;
    
    // Send to order room
    io.to(`order_${orderId}`).emit('order_status_update', {
      orderId,
      ...updateData,
      timestamp: new Date().toISOString()
    });
    
    // Send personalized notification
    const notification = {
      type: 'order_update',
      title: `Order ${updateData.status.replace('_', ' ').toUpperCase()}`,
      message: getOrderStatusMessage(updateData.status),
      orderId,
      orderNumber: updateData.orderNumber,
      icon: getOrderStatusIcon(updateData.status),
      priority: 'high'
    };
    
    sendNotificationToUser(userId, notification);
  }
};

// Helper functions
const getOrderStatusMessage = (status) => {
  const messages = {
    'pending': 'Your order has been received and is being processed.',
    'confirmed': 'Great! Your order is confirmed and being prepared.',
    'preparing': 'Our chefs are preparing your fresh meat order.',
    'ready_for_pickup': 'Your order is ready and being packed!',
    'out_for_delivery': 'Your order is on the way! Driver details updated.',
    'delivered': '🎉 Your order has been delivered! Enjoy your fresh meat!'
  };
  return messages[status] || `Order status updated to ${status}`;
};

const getOrderStatusIcon = (status) => {
  const icons = {
    'pending': '⏳',
    'confirmed': '✅',
    'preparing': '👨‍🍳',
    'ready_for_pickup': '📦',
    'out_for_delivery': '🚚',
    'delivered': '🎉'
  };
  return icons[status] || '📋';
};

module.exports = { 
  initializeSocket, 
  sendNotificationToUser,
  broadcastNotification,
  emitOrderUpdate
};
