const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// Generate UPI QR code for direct payment
router.post('/qr-code', async (req, res) => {
  try {
    const { orderId } = req.body;
    const userId = req.user.id;
    
    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: 'Order ID is required'
      });
    }

    // Get order details
    const client = await pool.connect();
    const orderResult = await client.query(
      `SELECT o.*, u.full_name, u.phone 
       FROM meatbox.orders o 
       JOIN meatbox.users u ON o.user_id = u.id 
       WHERE o.id = $1 AND o.user_id = $2`,
      [orderId, userId]
    );
    client.release();
    
    if (orderResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }
    
    const order = orderResult.rows[0];
    const amount = parseFloat(order.total_amount).toFixed(2);
    
    // Generate UPI payment link
    const upiLink = `upi://pay?pa=${process.env.BUSINESS_UPI_ID || 'meatbox@paytm'}&pn=${process.env.BUSINESS_NAME || 'MeatBox'}&am=${amount}&tn=Payment for order ${order.order_number}&cu=INR`;
    
    res.json({
      success: true,
      data: {
        qrCodeData: upiLink,
        amount: amount,
        orderNumber: order.order_number,
        businessUPI: process.env.BUSINESS_UPI_ID || 'meatbox@paytm'
      }
    });
    
  } catch (error) {
    console.error('Generate UPI QR error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating UPI QR code'
    });
  }
});

// Create Stripe UPI payment intent
router.post('/stripe/create', async (req, res) => {
  try {
    const { orderId } = req.body;
    
    // Placeholder for Stripe UPI integration
    res.json({
      success: true,
      message: 'Stripe UPI integration placeholder',
      data: {
        orderId,
        paymentIntentId: `pi_test_${Date.now()}`,
        clientSecret: `pi_test_${Date.now()}_secret`
      }
    });
    
  } catch (error) {
    console.error('Create Stripe UPI payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating UPI payment'
    });
  }
});

// Verify payment status
router.get('/verify/:paymentId', async (req, res) => {
  try {
    const { paymentId } = req.params;
    const userId = req.user.id;
    
    res.json({
      success: true,
      data: {
        status: 'pending',
        paymentId,
        userId
      }
    });
    
  } catch (error) {
    console.error('Verify UPI payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error verifying payment'
    });
  }
});

// Confirm manual UPI payment
router.post('/confirm', async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { orderId, upiTransactionId } = req.body;
    const userId = req.user.id;
    
    if (!orderId || !upiTransactionId) {
      return res.status(400).json({
        success: false,
        message: 'orderId and upiTransactionId are required'
      });
    }
    
    await client.query('BEGIN');
    
    // Update order status
    await client.query(
      `UPDATE meatbox.orders 
       SET status = $1, payment_status = $2, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $3 AND user_id = $4`,
      ['confirmed', 'paid', orderId, userId]
    );
    
    await client.query('COMMIT');
    
    // Send success notification
    if (global.sendNotificationToUser) {
      global.sendNotificationToUser(userId, {
        type: 'payment_success',
        title: '💳 UPI Payment Successful!',
        message: 'Your UPI payment was successful. Order confirmed!',
        icon: '✅',
        orderId
      });
    }
    
    res.json({
      success: true,
      message: 'UPI payment confirmed successfully',
      data: {
        orderId,
        transactionId: upiTransactionId,
        status: 'success'
      }
    });
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Confirm UPI payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error confirming UPI payment'
    });
  } finally {
    client.release();
  }
});

// Get payment history
router.get('/history', async (req, res) => {
  const client = await pool.connect();
  
  try {
    const userId = req.user.id;
    const { limit = 20, offset = 0 } = req.query;
    
    const result = await client.query(
      `SELECT o.id, o.order_number, o.total_amount, o.status, o.payment_status, o.created_at
       FROM meatbox.orders o 
       WHERE o.user_id = $1 AND o.payment_status IS NOT NULL
       ORDER BY o.created_at DESC 
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );
    
    res.json({
      success: true,
      data: result.rows
    });
    
  } catch (error) {
    console.error('Get UPI payment history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching payment history'
    });
  } finally {
    client.release();
  }
});

// Check QR code status
router.get('/qr-status/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    
    // Placeholder implementation
    res.json({
      success: true,
      data: {
        status: 'active',
        sessionId,
        expiresAt: new Date(Date.now() + 10 * 60000).toISOString(),
        message: 'QR session status check'
      }
    });
    
  } catch (error) {
    console.error('Check QR status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error checking QR status'
    });
  }
});

module.exports = router;
