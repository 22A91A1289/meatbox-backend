const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// All payment routes require authentication
router.use(authenticateToken);

// Create payment intent
router.post('/create-intent', async (req, res) => {
  try {
    const { orderId, amount } = req.body;
    const userId = req.user.id;
    
    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: 'Order ID is required'
      });
    }
    
    res.json({
      success: true,
      message: 'Payment intent created successfully',
      data: {
        paymentIntentId: `pi_${Date.now()}`,
        clientSecret: `pi_${Date.now()}_secret`,
        amount: amount || 100,
        currency: 'INR'
      }
    });
    
  } catch (error) {
    console.error('Create payment intent error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating payment intent'
    });
  }
});

// Confirm payment
router.post('/confirm', async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { orderId, paymentIntentId } = req.body;
    const userId = req.user.id;
    
    await client.query('BEGIN');
    
    // Update order status
    await client.query(
      `UPDATE meatbox.orders 
       SET status = $1, payment_status = $2, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $3 AND user_id = $4`,
      ['confirmed', 'paid', orderId, userId]
    );
    
    await client.query('COMMIT');
    
    res.json({
      success: true,
      message: 'Payment confirmed successfully',
      data: {
        orderId,
        paymentIntentId,
        status: 'success'
      }
    });
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Confirm payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error confirming payment'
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
    
    const result = await client.query(
      `SELECT o.id, o.order_number, o.total_amount, o.status, o.payment_status, o.created_at
       FROM meatbox.orders o 
       WHERE o.user_id = $1 AND o.payment_status IS NOT NULL
       ORDER BY o.created_at DESC 
       LIMIT 20`,
      [userId]
    );
    
    res.json({
      success: true,
      data: result.rows
    });
    
  } catch (error) {
    console.error('Get payment history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching payment history'
    });
  } finally {
    client.release();
  }
});

// Process refund
router.post('/:paymentId/refund', async (req, res) => {
  try {
    const { paymentId } = req.params;
    
    res.json({
      success: true,
      message: 'Refund functionality placeholder',
      data: {
        paymentId,
        refundId: `re_${Date.now()}`,
        status: 'processed'
      }
    });
    
  } catch (error) {
    console.error('Process refund error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing refund'
    });
  }
});

module.exports = router;
