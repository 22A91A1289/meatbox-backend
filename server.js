const express = require('express');
const http = require('http');
const cors = require('cors');
const dotenv = require('dotenv');
const { Server } = require('socket.io');

// Load environment variables FIRST
dotenv.config();

// Import database config
const { testConnection } = require('./src/config/database');

// Initialize Express app
const app = express();
const server = http.createServer(app);

// Initialize Socket.IO
const io = new Server(server, {
  cors: {
    origin: [
      'http://localhost:3000',
      'http://192.168.1.100:3000',
      'http://192.168.31.15:3000',  // Your actual IP address
      'http://10.0.2.2:3000',
      'http://localhost:19006',
      'http://192.168.31.15:8081',  // Expo dev server
      'exp://192.168.31.15:8081',   // Expo protocol
      '*'
    ],
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Global variables for Socket.IO
global.io = io;
const connectedUsers = new Map();

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);

  socket.on('register_user', (userId) => {
    const userIdStr = userId.toString();
    connectedUsers.set(userIdStr, socket.id);
    socket.join(`user_${userId}`);
    console.log(`👤 User ${userId} registered for updates`);
    
    socket.emit('connected', {
      message: '🔗 Connected to MeatBox server',
      userId,
      timestamp: new Date().toISOString()
    });
  });

  socket.on('disconnect', () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
    for (const [userId, socketId] of connectedUsers.entries()) {
      if (socketId === socket.id) {
        connectedUsers.delete(userId);
        console.log(`👤 User ${userId} disconnected`);
        break;
      }
    }
  });
});

// Global utility functions
global.sendNotificationToUser = (userId, notification) => {
  const userIdStr = userId.toString();
  if (connectedUsers.has(userIdStr)) {
    io.to(`user_${userId}`).emit('notification', {
      ...notification,
      timestamp: new Date().toISOString()
    });
    console.log(`🔔 Notification sent to user ${userId}: ${notification.title}`);
  } else {
    console.log(`📱 User ${userId} offline - notification stored`);
  }
};

global.emitOrderUpdate = (orderId, updateData) => {
  io.to(`order_${orderId}`).emit('order_status_update', {
    orderId,
    ...updateData,
    timestamp: new Date().toISOString()
  });
  
  if (updateData.userId) {
    io.to(`user_${updateData.userId}`).emit('order_notification', {
      type: 'order_update',
      title: `Order ${updateData.status?.replace('_', ' ').toUpperCase()}`,
      orderId,
      status: updateData.status,
      timestamp: new Date().toISOString()
    });
  }
  
  console.log(`📦 Order update emitted for ${orderId}: ${updateData.status}`);
};

// Middleware configuration
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://192.168.1.100:3000',
    'http://192.168.31.15:3000',  // Your actual IP address
    'http://10.0.2.2:3000',
    'http://localhost:19006',
    'http://192.168.31.15:8081',  // Expo dev server
    'exp://192.168.31.15:8081'    // Expo protocol
  ],
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging
app.use((req, res, next) => {
  console.log(`📝 ${req.method} ${req.url} - ${new Date().toISOString()}`);
  next();
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: '🍖 MeatBox API is running!',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    realtime: {
      connected_users: connectedUsers.size,
      socket_server: 'active'
    }
  });
});

// API Documentation
app.get('/api/docs', (req, res) => {
  res.json({
    success: true,
    message: '🍖 MeatBox API Documentation',
    version: '1.0.0',
    endpoints: {
      health: 'GET /api/health',
      docs: 'GET /api/docs',
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        sendResetOTP: 'POST /api/auth/send-reset-otp',
        testEmail: 'POST /api/auth/test-email'
      },
      products: {
        getAll: 'GET /api/products',
        getCategories: 'GET /api/products/categories',
        getBestSellers: 'GET /api/products/best-sellers',
        getById: 'GET /api/products/:id'
      },
      cart: {
        add: 'POST /api/cart/add',
        get: 'GET /api/cart',
        update: 'PATCH /api/cart/items/:cartItemId',
        remove: 'DELETE /api/cart/items/:cartItemId',
        clear: 'DELETE /api/cart/clear'
      },
      orders: {
        create: 'POST /api/orders',
        getUserOrders: 'GET /api/orders',
        getById: 'GET /api/orders/:orderId',
        track: 'GET /api/orders/:orderId/track'
      },
      users: {
        getProfile: 'GET /api/users/profile',
        updateProfile: 'PATCH /api/users/profile'
      }
    }
  });
});

// Import routes with error handling
try {
  const authRoutes = require('./src/routes/auth');
  const productRoutes = require('./src/routes/products');
  const orderRoutes = require('./src/routes/orders');
  const userRoutes = require('./src/routes/users');
  const cartRoutes = require('./src/routes/cart');
  const notificationRoutes = require('./src/routes/notifications');
  const locationRoutes = require('./src/routes/location');
  const paymentRoutes = require('./src/routes/payments');
  const upiPaymentRoutes = require('./src/routes/upiPayments');

  // Use routes
  app.use('/api/auth', authRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/location', locationRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/upi', upiPaymentRoutes);
  
  console.log('✅ All routes imported successfully');
} catch (error) {
  console.error('❌ Error importing routes:', error.message);
  process.exit(1);
}

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('🚨 Unhandled Error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Server error'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
    available_endpoints: [
      'GET /api/health',
      'GET /api/docs',
      'POST /api/auth/register',
      'POST /api/auth/login'
    ]
  });
});

// Server startup
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    console.log('🚀 Starting MeatBox Server...');
    
    // Test database connection FIRST
    console.log('🗄️  Testing database connection...');
    await testConnection();
    console.log('✅ Database connected successfully');
    
    // Start server
    server.listen(PORT, '0.0.0.0', () => {
      console.log('\n🚀 ================================');
      console.log('🍖 MeatBox API Server Started');
      console.log(`🌐 URL: http://localhost:${PORT}`);
      console.log(`📋 Docs: http://localhost:${PORT}/api/docs`);
      console.log(`🗄️  Database: ${process.env.DB_NAME || 'meatbox_db'}`);
      console.log(`⚡ Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log('🔄 Real-time: Socket.IO enabled');
      console.log(`👥 Connected Users: ${connectedUsers.size}`);
      console.log('🚀 ================================\n');
    });
    
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    console.error('💡 Check your .env file and database connection');
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down server gracefully...');
  io.close(() => {
    console.log('🔌 Socket connections closed');
  });
  server.close(() => {
    console.log('🌐 HTTP server closed');
    process.exit(0);
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('💥 Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 Unhandled Rejection:', reason);
  process.exit(1);
});

// Start the server
startServer();

module.exports = { app, server, io };
