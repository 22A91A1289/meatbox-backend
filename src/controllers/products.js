const { pool } = require('../config/database');

const getCategories = async (req, res) => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      'SELECT * FROM meatbox.categories WHERE is_active = true ORDER BY id'
    );

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching categories',
    });
  } finally {
    client.release();
  }
};

const getProducts = async (req, res) => {
  const client = await pool.connect();
  try {
    const { category, search, sort = 'popular', limit = 50, offset = 0 } = req.query;

    let query = `
      SELECT p.*, c.name as category_name,
             CASE 
               WHEN p.original_price > 0 AND p.original_price > p.price 
               THEN ROUND(((p.original_price - p.price) / p.original_price * 100)::numeric, 0)
               ELSE p.discount_percentage 
             END as calculated_discount
      FROM meatbox.products p 
      JOIN meatbox.categories c ON p.category_id = c.id 
      WHERE p.is_active = true
    `;
    
    const queryParams = [];
    let paramCount = 0;

    if (category && category !== 'All') {
      paramCount++;
      query += ` AND c.name ILIKE $${paramCount}`;
      queryParams.push(category);
    }

    if (search) {
      paramCount++;
      query += ` AND p.name ILIKE $${paramCount}`;
      queryParams.push(`%${search}%`);
    }

    // Add sorting
    switch (sort) {
      case 'price_low':
        query += ' ORDER BY p.price ASC';
        break;
      case 'price_high':
        query += ' ORDER BY p.price DESC';
        break;
      case 'rating':
        query += ' ORDER BY p.rating DESC, p.sold_count DESC';
        break;
      case 'newest':
        query += ' ORDER BY p.created_at DESC';
        break;
      default:
        query += ' ORDER BY p.sold_count DESC, p.rating DESC';
    }

    // Add pagination
    paramCount++;
    query += ` LIMIT $${paramCount}`;
    queryParams.push(parseInt(limit));

    paramCount++;
    query += ` OFFSET $${paramCount}`;
    queryParams.push(parseInt(offset));

    const result = await client.query(query, queryParams);

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) as total
      FROM meatbox.products p 
      JOIN meatbox.categories c ON p.category_id = c.id 
      WHERE p.is_active = true
    `;
    
    const countParams = [];
    let countParamCount = 0;

    if (category && category !== 'All') {
      countParamCount++;
      countQuery += ` AND c.name ILIKE $${countParamCount}`;
      countParams.push(category);
    }

    if (search) {
      countParamCount++;
      countQuery += ` AND p.name ILIKE $${countParamCount}`;
      countParams.push(`%${search}%`);
    }

    const countResult = await client.query(countQuery, countParams);

    res.json({
      success: true,
      data: result.rows,
      pagination: {
        total: parseInt(countResult.rows[0].total),
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: parseInt(offset) + parseInt(limit) < parseInt(countResult.rows.total)
      }
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching products',
    });
  } finally {
    client.release();
  }
};

const getBestSellers = async (req, res) => {
  const client = await pool.connect();
  try {
    const { limit = 10 } = req.query;

    const result = await client.query(
      `SELECT p.*, c.name as category_name,
              CASE 
                WHEN p.original_price > 0 AND p.original_price > p.price 
                THEN ROUND(((p.original_price - p.price) / p.original_price * 100)::numeric, 0)
                ELSE p.discount_percentage 
              END as calculated_discount
       FROM meatbox.products p 
       JOIN meatbox.categories c ON p.category_id = c.id 
       WHERE p.is_active = true 
       ORDER BY p.sold_count DESC, p.rating DESC 
       LIMIT $1`,
      [parseInt(limit)]
    );

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error('Error fetching best sellers:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching best sellers',
    });
  } finally {
    client.release();
  }
};

const getProductById = async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;

    const result = await client.query(
      `SELECT p.*, c.name as category_name,
              CASE 
                WHEN p.original_price > 0 AND p.original_price > p.price 
                THEN ROUND(((p.original_price - p.price) / p.original_price * 100)::numeric, 0)
                ELSE p.discount_percentage 
              END as calculated_discount
       FROM meatbox.products p 
       JOIN meatbox.categories c ON p.category_id = c.id 
       WHERE p.id = $1 AND p.is_active = true`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching product',
    });
  } finally {
    client.release();
  }
};

module.exports = {
  getCategories,
  getProducts,
  getBestSellers,
  getProductById,
};
