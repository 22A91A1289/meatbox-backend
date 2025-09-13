const { pool } = require('../config/database');

// Enhanced order status progression with delivery tracking
const ORDER_STATUS_FLOW = {
  'pending': { next: 'confirmed', delay: 30000, message: 'Order confirmed! We\'re preparing your fresh meat.' },
  'confirmed': { next: 'preparing', delay: 300000, message: 'Your order is being prepared by our expert team.' },
  'preparing': { next: 'ready_for_pickup', delay: 600000, message: 'Your order is ready and being packed!' },
  'ready_for_pickup': { next: 'out_for_delivery', delay: 180000, message: 'Driver assigned! Your order is on the way.' },
  'out_for_delivery': { next: 'delivered', delay: 1800000, message: 'Your fresh meat is being delivered!' },
  'delivered': { next: null, delay: 0, message: '🎉 Order delivered! Enjoy your fresh meat!' }
};

// Create new order
const createOrder = async (req, res) => {
  const client = await pool.connect();
  
  try {
    const userId = req.user.id;
    const { items, deliveryAddress, paymentMethod = 'cash_on_delivery', notes = '' } = req.body;
    
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Order items are required'
      });
    }
    
    if (!deliveryAddress) {
      return res.status(400).json({
        success: false,
        message: 'Delivery address is required'
      });
    }
    
    await client.query('BEGIN');
    
    // Calculate total amount
    let totalAmount = 0;
    const validItems = [];
    
    for (const item of items) {
      const productResult = await client.query(
        'SELECT id, name, price FROM meatbox.products WHERE id = $1',
        [item.productId]
      );
      
      if (productResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          success: false,
          message: `Product with ID ${item.productId} not found`
        });
      }
      
      const product = productResult.rows[0];
      const itemTotal = parseFloat(product.price) * parseInt(item.quantity);
      totalAmount += itemTotal;
      
      validItems.push({
        productId: item.productId,
        productName: product.name,
        quantity: parseInt(item.quantity),
        unitPrice: parseFloat(product.price),
        totalPrice: itemTotal
      });
    }
    
    // Add delivery fee
    const deliveryFee = 50; // ₹50 delivery fee
    totalAmount += deliveryFee;
    
    // Generate order number
    const orderNumber = `MB${Date.now()}${Math.floor(Math.random() * 1000)}`;
    
    // Create order
    const orderResult = await client.query(
      `INSERT INTO meatbox.orders 
       (user_id, order_number, total_amount, delivery_address, payment_method, status, notes, created_at) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP) 
       RETURNING *`,
      [userId, orderNumber, totalAmount, deliveryAddress, paymentMethod, 'pending', notes]
    );
    
    const order = orderResult.rows[0];
    
    // Add order items
    for (const item of validItems) {
      await client.query(
        `INSERT INTO meatbox.order_items 
         (order_id, product_id, quantity, unit_price) 
         VALUES ($1, $2, $3, $4)`,
        [order.id, item.productId, item.quantity, item.unitPrice]
      );
    }
    
    await client.query('COMMIT');
    
    // Start automatic order progression
    setTimeout(() => {
      updateOrderStatus(order.id, 'confirmed', userId);
    }, ORDER_STATUS_FLOW.pending.delay);
    
    // Send notification
    if (global.sendNotificationToUser) {
      global.sendNotificationToUser(userId, {
        type: 'order_created',
        title: 'Order Placed Successfully!',
        message: `Your order ${orderNumber} has been placed successfully.`,
        orderId: order.id,
        icon: '🛒'
      });
    }
    
    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: {
        ...order,
        items: validItems,
        deliveryFee
      }
    });
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Create order error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating order'
    });
  } finally {
    client.release();
  }
};

// Update order status with real-time notifications
const updateOrderStatus = async (orderId, status, userId = null, driverInfo = null) => {
  const client = await pool.connect();
  
  try {
    // Update order in database
    const result = await client.query(
      `UPDATE meatbox.orders 
       SET status = $1, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2 RETURNING *`,
      [status, orderId]
    );
    
    if (result.rows.length > 0) {
      const order = result.rows[0];
      const targetUserId = userId || order.user_id;
      
      // Prepare detailed update data
      const updateData = {
        orderId,
        status,
        orderNumber: order.order_number,
        updatedAt: order.updated_at,
        estimatedDelivery: getEstimatedDelivery(status),
        driverInfo: driverInfo || null
      };
      
      // Real-time order update to user
      if (global.emitOrderUpdate) {
        global.emitOrderUpdate(orderId, updateData);
      }
      
      // User notification with custom message
      const statusMessage = ORDER_STATUS_FLOW[status]?.message || `Order status updated to ${status}`;
      
      if (global.sendNotificationToUser) {
        global.sendNotificationToUser(targetUserId, {
          type: 'order_status_update',
          title: `Order ${status.replace('_', ' ').toUpperCase()}`,
          message: statusMessage,
          orderId,
          orderNumber: order.order_number,
          status,
          icon: getStatusIcon(status)
        });
      }
      
      console.log(`Order ${order.order_number} status updated to: ${status}`);
      
      // Continue automatic progression
      const nextFlow = ORDER_STATUS_FLOW[status];
      if (nextFlow?.next) {
        setTimeout(() => {
          updateOrderStatus(orderId, nextFlow.next, targetUserId, getDynamicDriverInfo());
        }, nextFlow.delay);
      }
    }
    
  } catch (error) {
    console.error('Error updating order status:', error);
  } finally {
    client.release();
  }
};

// Get user orders
const getUserOrders = async (req, res) => {
  const client = await pool.connect();
  
  try {
    const userId = req.user.id;
    const { limit = 20, offset = 0, status } = req.query;
    
    let query = `
      SELECT o.*, 
             json_agg(
               json_build_object(
                 'id', oi.id,
                 'product_id', oi.product_id,
                 'product_name', p.name,
                 'quantity', oi.quantity,
                 'unit_price', oi.unit_price
               )
             ) as items
      FROM meatbox.orders o
      LEFT JOIN meatbox.order_items oi ON o.id = oi.order_id
      LEFT JOIN meatbox.products p ON oi.product_id = p.id
      WHERE o.user_id = $1
    `;
    
    const queryParams = [userId];
    let paramCount = 1;
    
    if (status) {
      paramCount++;
      query += ` AND o.status = $${paramCount}`;
      queryParams.push(status);
    }
    
    query += ` GROUP BY o.id ORDER BY o.created_at DESC`;
    
    // Add pagination
    paramCount++;
    query += ` LIMIT $${paramCount}`;
    queryParams.push(parseInt(limit));
    
    paramCount++;
    query += ` OFFSET $${paramCount}`;
    queryParams.push(parseInt(offset));
    
    const result = await client.query(query, queryParams);
    
    res.json({
      success: true,
      data: result.rows,
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: result.rows.length === parseInt(limit)
      }
    });
    
  } catch (error) {
    console.error('Get user orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching orders'
    });
  } finally {
    client.release();
  }
};

// Get order by ID
const getOrderById = async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { orderId } = req.params;
    const userId = req.user.id;
    
    const result = await client.query(`
      SELECT o.*, 
             json_agg(
               json_build_object(
                 'id', oi.id,
                 'product_id', oi.product_id,
                 'product_name', p.name,
                 'quantity', oi.quantity,
                 'unit_price', oi.unit_price
               )
             ) as items
      FROM meatbox.orders o
      LEFT JOIN meatbox.order_items oi ON o.id = oi.order_id
      LEFT JOIN meatbox.products p ON oi.product_id = p.id
      WHERE o.id = $1 AND o.user_id = $2
      GROUP BY o.id
    `, [orderId, userId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
    
  } catch (error) {
    console.error('Get order by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching order'
    });
  } finally {
    client.release();
  }
};

// Admin update order status
const adminUpdateOrderStatus = async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { orderId } = req.params;
    const { status, driverInfo } = req.body;
    
    // Validate status
    const validStatuses = Object.keys(ORDER_STATUS_FLOW);
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Valid statuses are: ${validStatuses.join(', ')}`
      });
    }
    
    const result = await client.query(
      'SELECT user_id FROM meatbox.orders WHERE id = $1',
      [orderId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }
    
    const userId = result.rows[0].user_id;
    
    // Update order status
    await updateOrderStatus(orderId, status, userId, driverInfo);
    
    res.json({
      success: true,
      message: 'Order status updated successfully'
    });
    
  } catch (error) {
    console.error('Admin update order status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating order status'
    });
  } finally {
    client.release();
  }
};

// Helper functions
const getEstimatedDelivery = (status) => {
  const now = new Date();
  const estimates = {
    'pending': new Date(now.getTime() + 45 * 60000), // 45 mins
    'confirmed': new Date(now.getTime() + 40 * 60000), // 40 mins
    'preparing': new Date(now.getTime() + 30 * 60000), // 30 mins
    'ready_for_pickup': new Date(now.getTime() + 20 * 60000), // 20 mins
    'out_for_delivery': new Date(now.getTime() + 15 * 60000), // 15 mins
    'delivered': new Date() // Now
  };
  return estimates[status] || new Date(now.getTime() + 30 * 60000);
};

const getStatusIcon = (status) => {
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

const getDynamicDriverInfo = () => {
  const drivers = [
    { name: 'Rajesh Kumar', phone: '+91 9876543210', vehicle: 'Bike', rating: 4.8 },
    { name: 'Amit Singh', phone: '+91 9876543211', vehicle: 'Scooter', rating: 4.9 },
    { name: 'Priya Sharma', phone: '+91 9876543212', vehicle: 'Bike', rating: 4.7 }
  ];
  return drivers[Math.floor(Math.random() * drivers.length)];
};

module.exports = {
  createOrder,
  updateOrderStatus,
  getUserOrders,
  getOrderById,
  adminUpdateOrderStatus
};
