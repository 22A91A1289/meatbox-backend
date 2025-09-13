// src/controllers/upiPayments.js
// ❌ REMOVED: const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const { pool } = require('../config/database');
const crypto = require('crypto');

// Generate UPI QR Code for payment
const generateUPIQRCode = async (req, res) => {
  const client = await pool.connect();
  try {
    const { orderId } = req.body;
    const userId = req.user.id;

    // Get order details
    const orderResult = await client.query(
      `SELECT o.*, u.full_name, u.phone
       FROM meatbox.orders o
       JOIN meatbox.users u ON o.user_id = u.id
       WHERE o.id = $1 AND o.user_id = $2`,
      [orderId, userId]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    const order = orderResult.rows[0];
    const amount = Math.round(parseFloat(order.total_amount) * 100);
    const sessionId = crypto.randomUUID();

    // Generate UPI deep link
    const upiLink = generateUPILink({
      payee: process.env.BUSINESS_UPI_ID || 'meatbox@paytm',
      payeeName: process.env.BUSINESS_NAME || 'MeatBox',
      amount: (amount / 100).toFixed(2),
      transactionNote: `Payment for order ${order.order_number}`,
      transactionRef: `MB${orderId}${Date.now()}`
    });

    // Save QR session (only if table exists)
    try {
      await client.query(
        `INSERT INTO meatbox.upi_qr_sessions
         (order_id, session_id, qr_code_data, amount, expires_at)
         VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP + INTERVAL '10 minutes')`,
        [orderId, sessionId, upiLink, amount]
      );
    } catch (tableError) {
      console.log('UPI QR sessions table not found, skipping...');
    }

    // Create UPI payment record (only if table exists)
    let paymentId = `temp_${Date.now()}`;
    try {
      const paymentResult = await client.query(
        `INSERT INTO meatbox.upi_payments
         (order_id, user_id, amount, status, gateway_provider, expires_at)
         VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP + INTERVAL '10 minutes')
         RETURNING *`,
        [orderId, userId, amount, 'pending', 'direct_upi']
      );
      paymentId = paymentResult.rows[0].id;
    } catch (tableError) {
      console.log('UPI payments table not found, using temp ID...');
    }

    res.json({
      success: true,
      data: {
        sessionId,
        qrCodeData: upiLink,
        amount: amount / 100,
        orderNumber: order.order_number,
        paymentId: paymentId,
        businessUPI: process.env.BUSINESS_UPI_ID || 'meatbox@paytm'
      }
    });
  } catch (error) {
    console.error('Generate UPI QR error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating UPI QR code'
    });
  } finally {
    client.release();
  }
};

// Manual payment confirmation (for direct UPI)
const confirmUPIPayment = async (req, res) => {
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
};

// Helper function to generate UPI payment link
const generateUPILink = ({ payee, payeeName, amount, transactionNote, transactionRef }) => {
  const upiParams = new URLSearchParams({
    pa: payee,
    pn: payeeName,
    am: amount,
    tn: transactionNote,
    tr: transactionRef,
    cu: 'INR'
  });
  return `upi://pay?${upiParams.toString()}`;
};

module.exports = {
  generateUPIQRCode,
  confirmUPIPayment
};
