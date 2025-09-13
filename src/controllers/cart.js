// src/controllers/cart.js
const { pool } = require('../config/database');

const addToCart = async (req, res) => {
  const client = await pool.connect();
  try {
    const userId = req.user.id;
    const { product_id, quantity } = req.body;

    if (!product_id || !quantity || quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Product ID and valid quantity are required'
      });
    }

    // Check if product exists
    const productResult = await client.query(
      'SELECT id, name, price FROM meatbox.products WHERE id = $1',
      [product_id]
    );

    if (productResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Check existing cart item
    const existingItem = await client.query(
      'SELECT id, quantity FROM meatbox.cart_items WHERE user_id = $1 AND product_id = $2',
      [userId, product_id]
    );

    if (existingItem.rows.length > 0) {
      // Update existing item
      const newQuantity = existingItem.rows[0].quantity + parseInt(quantity);
      await client.query(
        'UPDATE meatbox.cart_items SET quantity = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [newQuantity, existingItem.rows[0].id]
      );
    } else {
      // Insert new item
      await client.query(
        'INSERT INTO meatbox.cart_items (user_id, product_id, quantity, created_at, updated_at) VALUES ($1, $2, $3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)',
        [userId, product_id, parseInt(quantity)]
      );
    }

    res.json({
      success: true,
      message: 'Item added to cart successfully'
    });
  } catch (error) {
    console.error('Add to cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding item to cart'
    });
  } finally {
    client.release();
  }
};

const getCart = async (req, res) => {
  const client = await pool.connect();
  try {
    const userId = req.user.id;
    const result = await client.query(
      `SELECT ci.id as cart_item_id, ci.quantity, ci.created_at as added_at,
       p.id as product_id, p.name, p.price, p.image_url,
       (ci.quantity * p.price) as total_price
       FROM meatbox.cart_items ci
       JOIN meatbox.products p ON ci.product_id = p.id
       WHERE ci.user_id = $1
       ORDER BY ci.created_at DESC`,
      [userId]
    );

    const items = result.rows;
    const subtotal = items.reduce((sum, item) => sum + parseFloat(item.total_price), 0);

    res.json({
      success: true,
      data: {
        items,
        summary: {
          subtotal: subtotal.toFixed(2),
          delivery_fee: '30.00',
          total: (subtotal + 30).toFixed(2),
          item_count: items.length
        }
      }
    });
  } catch (error) {
    console.error('Get cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching cart'
    });
  } finally {
    client.release();
  }
};

const updateCartItem = async (req, res) => {
  const client = await pool.connect();
  try {
    const userId = req.user.id;
    const { cartItemId } = req.params;
    const { quantity } = req.body;

    if (!quantity || quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid quantity is required'
      });
    }

    const result = await client.query(
      'UPDATE meatbox.cart_items SET quantity = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND user_id = $3 RETURNING *',
      [parseInt(quantity), cartItemId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Cart item not found'
      });
    }

    res.json({
      success: true,
      message: 'Cart item updated successfully'
    });
  } catch (error) {
    console.error('Update cart item error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating cart item'
    });
  } finally {
    client.release();
  }
};

const removeFromCart = async (req, res) => {
  const client = await pool.connect();
  try {
    const userId = req.user.id;
    const { cartItemId } = req.params;

    const result = await client.query(
      'DELETE FROM meatbox.cart_items WHERE id = $1 AND user_id = $2 RETURNING *',
      [cartItemId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Cart item not found'
      });
    }

    res.json({
      success: true,
      message: 'Item removed from cart successfully'
    });
  } catch (error) {
    console.error('Remove from cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Error removing item from cart'
    });
  } finally {
    client.release();
  }
};

const clearCart = async (req, res) => {
  const client = await pool.connect();
  try {
    const userId = req.user.id;

    const result = await client.query(
      'DELETE FROM meatbox.cart_items WHERE user_id = $1 RETURNING *',
      [userId]
    );

    res.json({
      success: true,
      message: 'Cart cleared successfully',
      deletedCount: result.rows.length
    });
  } catch (error) {
    console.error('Clear cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Error clearing cart'
    });
  } finally {
    client.release();
  }
};

module.exports = {
  addToCart,
  getCart,
  updateCartItem,
  removeFromCart,
  clearCart
};
