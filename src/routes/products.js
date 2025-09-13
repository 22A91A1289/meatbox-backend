const express = require('express');
const { 
  getCategories, 
  getProducts, 
  getBestSellers, 
  getProductById 
} = require('../controllers/products');

const router = express.Router();

// Public routes - no authentication required
router.get('/categories', getCategories);
router.get('/best-sellers', getBestSellers);
router.get('/search', getProducts); // For search functionality
router.get('/:id', getProductById);
router.get('/', getProducts);

module.exports = router;
