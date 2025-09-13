const express = require('express');
const {
  register,
  login,
  refreshToken,
  sendPasswordResetOTP,
  verifyOTPAndResetPassword,
  verifyEmailOTP,
  testEmail
} = require('../controllers/auth');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Public routes
router.post('/register', register);
router.post('/login', login);
router.post('/send-reset-otp', sendPasswordResetOTP);
router.post('/verify-otp-reset', verifyOTPAndResetPassword);
router.post('/verify-email-otp', verifyEmailOTP);
router.post('/test-email', testEmail);

// Protected routes
router.post('/refresh-token', authenticateToken, refreshToken);

// Test route
router.get('/test', (req, res) => {
  res.json({
    success: true,
    message: 'Auth routes are working!',
    routes: {
      public: [
        'POST /api/auth/register',
        'POST /api/auth/login',
        'POST /api/auth/send-reset-otp',
        'POST /api/auth/verify-otp-reset',
        'POST /api/auth/verify-email-otp',
        'POST /api/auth/test-email'
      ],
      protected: [
        'POST /api/auth/refresh-token'
      ]
    }
  });
});

module.exports = router;
