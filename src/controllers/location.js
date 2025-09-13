const { pool } = require('../config/database');

// Update delivery agent location
const updateDeliveryAgentLocation = async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { agentId } = req.params;
    const { latitude, longitude, address } = req.body;
    
    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      });
    }
    
    // Update agent's current location
    const result = await client.query(
      `UPDATE meatbox.delivery_agents 
       SET current_latitude = $1, current_longitude = $2, last_location_update = CURRENT_TIMESTAMP 
       WHERE id = $3 AND is_active = true 
       RETURNING *`,
      [latitude, longitude, agentId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Delivery agent not found'
      });
    }
    
    // Get agent's current active deliveries
    const deliveryResult = await client.query(
      `SELECT o.id as order_id, o.user_id, o.order_number 
       FROM meatbox.orders o 
       WHERE o.delivery_agent_id = $1 AND o.status IN ('out_for_delivery')`,
      [agentId]
    );
    
    // Update tracking for all active deliveries
    for (const delivery of deliveryResult.rows) {
      await client.query(
        `INSERT INTO meatbox.delivery_tracking (order_id, delivery_agent_id, latitude, longitude, address) 
         VALUES ($1, $2, $3, $4, $5)`,
        [delivery.order_id, agentId, latitude, longitude, address]
      );
      
      // Send real-time update to customer
      if (global.io) {
        global.io.to(`user_${delivery.user_id}`).emit('delivery_location_update', {
          orderId: delivery.order_id,
          orderNumber: delivery.order_number,
          location: { latitude, longitude, address },
          timestamp: new Date().toISOString(),
          estimatedArrival: calculateETA(latitude, longitude, delivery.delivery_address)
        });
      }
    }
    
    res.json({
      success: true,
      message: 'Location updated successfully',
      data: {
        agentId,
        location: { latitude, longitude, address },
        activeDeliveries: deliveryResult.rows.length
      }
    });
    
  } catch (error) {
    console.error('Error updating agent location:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating location'
    });
  } finally {
    client.release();
  }
};

// Get delivery tracking for an order
const getOrderTracking = async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { orderId } = req.params;
    const userId = req.user.id;
    
    // Verify order belongs to user
    const orderResult = await client.query(
      'SELECT * FROM meatbox.orders WHERE id = $1 AND user_id = $2',
      [orderId, userId]
    );
    
    if (orderResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }
    
    const order = orderResult.rows[0];
    
    // Get latest delivery tracking
    const trackingResult = await client.query(
      `SELECT dt.*, da.name as agent_name, da.phone as agent_phone, da.vehicle_type
       FROM meatbox.delivery_tracking dt
       LEFT JOIN meatbox.delivery_agents da ON dt.delivery_agent_id = da.id
       WHERE dt.order_id = $1
       ORDER BY dt.timestamp DESC
       LIMIT 10`,
      [orderId]
    );
    
    // Get delivery agent's current location if assigned
    let currentAgentLocation = null;
    if (order.delivery_agent_id) {
      const agentResult = await client.query(
        `SELECT current_latitude, current_longitude, name, phone, vehicle_type, last_location_update
         FROM meatbox.delivery_agents 
         WHERE id = $1`,
        [order.delivery_agent_id]
      );
      
      if (agentResult.rows.length > 0) {
        currentAgentLocation = agentResult.rows[0];
      }
    }
    
    res.json({
      success: true,
      data: {
        order: {
          id: order.id,
          orderNumber: order.order_number,
          status: order.status,
          deliveryAddress: order.delivery_address
        },
        currentLocation: currentAgentLocation,
        trackingHistory: trackingResult.rows,
        estimatedArrival: order.estimated_delivery || null
      }
    });
    
  } catch (error) {
    console.error('Error fetching order tracking:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching tracking information'
    });
  } finally {
    client.release();
  }
};

// Get nearby delivery agents
const getNearbyAgents = async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { latitude, longitude, radius = 5 } = req.query; // radius in km
    
    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      });
    }
    
    // Calculate distance using Haversine formula
    const result = await client.query(
      `SELECT id, name, phone, vehicle_type, current_latitude, current_longitude,
              (6371 * acos(cos(radians($1)) * cos(radians(current_latitude)) * 
              cos(radians(current_longitude) - radians($2)) + 
              sin(radians($1)) * sin(radians(current_latitude)))) AS distance
       FROM meatbox.delivery_agents 
       WHERE is_active = true AND is_available = true 
       AND current_latitude IS NOT NULL AND current_longitude IS NOT NULL
       HAVING distance < $3
       ORDER BY distance
       LIMIT 10`,
      [latitude, longitude, radius]
    );
    
    res.json({
      success: true,
      data: result.rows
    });
    
  } catch (error) {
    console.error('Error finding nearby agents:', error);
    res.status(500).json({
      success: false,
      message: 'Error finding nearby delivery agents'
    });
  } finally {
    client.release();
  }
};

// Assign delivery agent to order
const assignDeliveryAgent = async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { orderId } = req.params;
    const { agentId } = req.body;
    
    await client.query('BEGIN');
    
    // Update order with agent assignment
    const orderResult = await client.query(
      `UPDATE meatbox.orders 
       SET delivery_agent_id = $1, status = 'out_for_delivery', updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2 
       RETURNING *`,
      [agentId, orderId]
    );
    
    if (orderResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }
    
    // Mark agent as unavailable
    await client.query(
      'UPDATE meatbox.delivery_agents SET is_available = false WHERE id = $1',
      [agentId]
    );
    
    await client.query('COMMIT');
    
    const order = orderResult.rows[0];
    
    // Send real-time notification to customer
    if (global.emitOrderUpdate) {
      global.emitOrderUpdate(orderId, {
        userId: order.user_id,
        status: 'out_for_delivery',
        orderNumber: order.order_number,
        agentAssigned: true
      });
    }
    
    res.json({
      success: true,
      message: 'Delivery agent assigned successfully',
      data: order
    });
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error assigning delivery agent:', error);
    res.status(500).json({
      success: false,
      message: 'Error assigning delivery agent'
    });
  } finally {
    client.release();
  }
};

// Update user location for real-time tracking
const updateUserLocation = async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { userId } = req.params;
    const { latitude, longitude, accuracy, speed, heading, altitude, timestamp } = req.body;
    
    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      });
    }
    
    // Update user's current location
    const result = await client.query(
      `UPDATE meatbox.users 
       SET current_latitude = $1, current_longitude = $2, last_location_update = CURRENT_TIMESTAMP 
       WHERE id = $3 AND is_active = true 
       RETURNING id, name, email, current_latitude, current_longitude, last_location_update`,
      [latitude, longitude, userId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Store location history for analytics
    await client.query(
      `INSERT INTO meatbox.user_location_history (user_id, latitude, longitude, accuracy, speed, heading, altitude, timestamp) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [userId, latitude, longitude, accuracy, speed, heading, altitude, timestamp || new Date().toISOString()]
    );
    
    // Get user's active orders for real-time updates
    const activeOrdersResult = await client.query(
      `SELECT o.id as order_id, o.order_number, o.status, o.delivery_agent_id
       FROM meatbox.orders o 
       WHERE o.user_id = $1 AND o.status IN ('confirmed', 'preparing', 'ready_for_pickup', 'out_for_delivery')`,
      [userId]
    );
    
    // Send real-time location update to connected clients
    if (global.io) {
      global.io.to(`user_${userId}`).emit('user_location_update', {
        userId,
        location: { latitude, longitude, accuracy, speed, heading, altitude },
        timestamp: new Date().toISOString(),
        activeOrders: activeOrdersResult.rows.length
      });
      
      // Notify delivery agents if user has active orders
      if (activeOrdersResult.rows.length > 0) {
        for (const order of activeOrdersResult.rows) {
          if (order.delivery_agent_id) {
            global.io.to(`agent_${order.delivery_agent_id}`).emit('customer_location_update', {
              orderId: order.order_id,
              orderNumber: order.order_number,
              customerLocation: { latitude, longitude, accuracy },
              timestamp: new Date().toISOString()
            });
          }
        }
      }
    }
    
    res.json({
      success: true,
      message: 'Location updated successfully',
      data: {
        userId,
        location: { latitude, longitude, accuracy, speed, heading, altitude },
        activeOrders: activeOrdersResult.rows.length,
        timestamp: new Date().toISOString()
      }
    });
    
  } catch (error) {
    console.error('Error updating user location:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating location'
    });
  } finally {
    client.release();
  }
};

// Get user's location history
const getUserLocationHistory = async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { userId } = req.params;
    const { limit = 50, offset = 0 } = req.query;
    
    // Verify user exists
    const userResult = await client.query(
      'SELECT id FROM meatbox.users WHERE id = $1 AND is_active = true',
      [userId]
    );
    
    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Get location history
    const result = await client.query(
      `SELECT latitude, longitude, accuracy, speed, heading, altitude, timestamp
       FROM meatbox.user_location_history 
       WHERE user_id = $1 
       ORDER BY timestamp DESC 
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );
    
    res.json({
      success: true,
      data: {
        userId,
        locations: result.rows,
        count: result.rows.length,
        pagination: {
          limit: parseInt(limit),
          offset: parseInt(offset)
        }
      }
    });
    
  } catch (error) {
    console.error('Error fetching user location history:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching location history'
    });
  } finally {
    client.release();
  }
};

// Get nearby users (for admin/analytics purposes)
const getNearbyUsers = async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { latitude, longitude, radius = 5 } = req.query; // radius in km
    
    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      });
    }
    
    // Calculate distance using Haversine formula
    const result = await client.query(
      `SELECT id, name, email, current_latitude, current_longitude, last_location_update,
              (6371 * acos(cos(radians($1)) * cos(radians(current_latitude)) * 
              cos(radians(current_longitude) - radians($2)) + 
              sin(radians($1)) * sin(radians(current_latitude)))) AS distance
       FROM meatbox.users 
       WHERE is_active = true 
       AND current_latitude IS NOT NULL AND current_longitude IS NOT NULL
       HAVING distance < $3
       ORDER BY distance
       LIMIT 20`,
      [latitude, longitude, radius]
    );
    
    res.json({
      success: true,
      data: result.rows
    });
    
  } catch (error) {
    console.error('Error finding nearby users:', error);
    res.status(500).json({
      success: false,
      message: 'Error finding nearby users'
    });
  } finally {
    client.release();
  }
};

// Helper function to calculate ETA
const calculateETA = (currentLat, currentLng, deliveryAddress) => {
  // This is a simplified ETA calculation
  // In production, you'd use Google Maps Directions API or similar
  const avgSpeed = 30; // km/h
  const estimatedDistance = 5; // km (you'd calculate this properly)
  const eta = new Date(Date.now() + (estimatedDistance / avgSpeed) * 60 * 60 * 1000);
  return eta;
};

module.exports = {
  updateDeliveryAgentLocation,
  getOrderTracking,
  getNearbyAgents,
  assignDeliveryAgent,
  updateUserLocation,
  getUserLocationHistory,
  getNearbyUsers
};
