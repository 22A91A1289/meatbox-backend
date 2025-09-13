const express = require('express');
const {
  updateDeliveryAgentLocation,
  getOrderTracking,
  getNearbyAgents,
  assignDeliveryAgent,
  updateUserLocation,
  getUserLocationHistory,
  getNearbyUsers
} = require('../controllers/location');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Public routes for delivery agents
router.patch('/agents/:agentId/location', updateDeliveryAgentLocation);
router.get('/agents/nearby', getNearbyAgents);

// User location routes (require authentication)
router.patch('/user/:userId', authenticateToken, updateUserLocation);
router.get('/user/:userId/history', authenticateToken, getUserLocationHistory);
router.get('/users/nearby', authenticateToken, getNearbyUsers);

// Protected routes for customers
router.get('/orders/:orderId/tracking', authenticateToken, getOrderTracking);

// Admin routes
router.patch('/orders/:orderId/assign-agent', assignDeliveryAgent);

module.exports = router;

