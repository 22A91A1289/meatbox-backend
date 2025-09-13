const express = require('express');
const { 
  addToCart, 
  getCart, 
  updateCartItem, 
  removeFromCart, 
  clearCart 
} = require('../controllers/cart');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// All cart routes require authentication
router.use(authenticateToken);

router.post('/add', addToCart);
router.get('/', getCart);
router.patch('/items/:cartItemId', updateCartItem);
router.delete('/items/:cartItemId', removeFromCart);
router.delete('/clear', clearCart);

module.exports = router;
