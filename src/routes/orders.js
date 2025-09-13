const express = require('express');
const { pool } = require('../config/database'); // ✅ ADDED missing import
const {
  createOrder,
  getUserOrders,
  getOrderById,
  adminUpdateOrderStatus
} = require('../controllers/orders');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.post('/', createOrder);
router.get('/', getUserOrders);
router.get('/:orderId', getOrderById);

// ✅ FIXED tracking route
router.get('/:orderId/track', async (req, res) => {
  const client = await pool.connect();
  try {
    const { orderId } = req.params;
    const userId = req.user.id;

    const result = await client.query(`
      SELECT o.*,
             json_agg(
               json_build_object(
                 'id', oi.id,
                 'product_name', p.name,
                 'quantity', oi.quantity,
                 'unit_price', oi.unit_price
               )
             ) as items
      FROM meatbox.orders o
      JOIN meatbox.order_items oi ON o.id = oi.order_id
      JOIN meatbox.products p ON oi.product_id = p.id
      WHERE o.id = $1 AND o.user_id = $2
      GROUP BY o.id
    `, [orderId, userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    const order = result.rows[0];

    // Helper functions
    const getEstimatedDelivery = (status) => {
      const now = new Date();
      const estimates = {
        'pending': new Date(now.getTime() + 45 * 60000),
        'confirmed': new Date(now.getTime() + 40 * 60000),
        'preparing': new Date(now.getTime() + 30 * 60000),
        'ready_for_pickup': new Date(now.getTime() + 20 * 60000),
        'out_for_delivery': new Date(now.getTime() + 15 * 60000),
        'delivered': new Date()
      };
      return estimates[status] || new Date(now.getTime() + 30 * 60000);
    };

    const getStatusIcon = (status) => {
      const icons = {
        'pending': '⏳',
        'confirmed': '✅',
        'preparing': '👨🍳',
        'ready_for_pickup': '📦',
        'out_for_delivery': '🚚',
        'delivered': '🎉'
      };
      return icons[status] || '📋';
    };

    const getTrackingSteps = (currentStatus) => {
      const allSteps = ['pending', 'confirmed', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'delivered'];
      const currentIndex = allSteps.indexOf(currentStatus);
      
      return allSteps.map((step, index) => ({
        status: step,
        completed: index <= currentIndex,
        current: index === currentIndex,
        icon: getStatusIcon(step),
        label: step.replace('_', ' ').toUpperCase()
      }));
    };

    res.json({
      success: true,
      data: {
        ...order,
        estimatedDelivery: getEstimatedDelivery(order.status),
        statusIcon: getStatusIcon(order.status),
        trackingSteps: getTrackingSteps(order.status)
      }
    });

  } catch (error) {
    console.error('Tracking error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching tracking'
    });
  } finally {
    client.release();
  }
});

router.patch('/:orderId/status', adminUpdateOrderStatus);

module.exports = router;
