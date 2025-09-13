import io from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';

const SOCKET_URL = 'http://192.168.1.100:3000';

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.unreadCount = 0;
    this.notificationListeners = [];
  }

  connect() {
    this.socket = io(SOCKET_URL, {
      transports: ['websocket'],
      timeout: 5000,
    });

    this.socket.on('connect', () => {
      console.log('🔌 Connected to MeatBox notifications');
      this.isConnected = true;
      this.registerUser();
    });

    this.socket.on('disconnect', () => {
      console.log('🔌 Disconnected from notifications');
      this.isConnected = false;
    });

    // Listen for notifications
    this.socket.on('notification', (notification) => {
      console.log('🔔 New notification:', notification);
      this.handleNotification(notification);
    });

    // Listen for unread count updates
    this.socket.on('unread_count', (data) => {
      this.unreadCount = data.count;
      this.notifyListeners('unread_count', data);
    });

    return this.socket;
  }

  async registerUser() {
    try {
      const userId = await AsyncStorage.getItem('userId');
      if (userId && this.socket?.connected) {
        this.socket.emit('register_user', userId);
        console.log(`👤 Registered for notifications: ${userId}`);
      }
    } catch (error) {
      console.error('Error registering user:', error);
    }
  }

  handleNotification(notification) {
    // Show alert for high priority notifications
    if (notification.priority === 'high' || notification.priority === 'urgent') {
      Alert.alert(
        notification.title,
        notification.message,
        [{ text: 'OK', onPress: () => {} }]
      );
    }

    // Notify all listeners
    this.notifyListeners('notification', notification);
  }

  // Add notification listener
  addNotificationListener(callback) {
    this.notificationListeners.push(callback);
  }

  // Remove notification listener
  removeNotificationListener(callback) {
    this.notificationListeners = this.notificationListeners.filter(
      listener => listener !== callback
    );
  }

  // Notify all listeners
  notifyListeners(type, data) {
    this.notificationListeners.forEach(listener => {
      listener(type, data);
    });
  }

  // Mark notification as read
  markAsRead(notificationId) {
    if (this.socket?.connected) {
      this.socket.emit('mark_notification_read', notificationId);
    }
  }

  // Get current unread count
  getUnreadCount() {
    return this.unreadCount;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }
}

export default new SocketService();
