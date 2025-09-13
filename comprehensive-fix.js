const { Pool } = require('pg');
require('dotenv').config();

// Database configuration
const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  max: 20,
  connectionTimeoutMillis: 30000,
  idleTimeoutMillis: 30000,
});

// New Freepik images for goat liver and prawns
const newImageMappings = [
  // Goat Liver - Different Freepik images
  { id: 12, name: 'Goat Liver', image_url: 'https://img.freepik.com/premium-photo/fresh-goat-liver-white-background-top-view_123827-17631.jpg' },
  { id: 17, name: 'Goat Liver', image_url: 'https://img.freepik.com/premium-photo/raw-goat-liver-pieces-white-background-top-view_123827-17640.jpg' },
  { id: 22, name: 'Goat Liver', image_url: 'https://img.freepik.com/premium-photo/fresh-goat-liver-slices-white-background-top-view_123827-17641.jpg' },
  
  // Prawns Medium - Different Freepik images
  { id: 11, name: 'Prawns Medium', image_url: 'https://img.freepik.com/premium-photo/fresh-medium-prawns-white-background-top-view_123827-17642.jpg' },
  { id: 16, name: 'Prawns Medium', image_url: 'https://img.freepik.com/premium-photo/medium-prawns-seafood-white-background-top-view_123827-17643.jpg' },
  { id: 21, name: 'Prawns Medium', image_url: 'https://img.freepik.com/premium-photo/fresh-medium-prawns-raw-seafood-white-background-top-view_123827-17644.jpg' }
];

async function comprehensiveFix() {
  const client = await pool.connect();
  
  try {
    console.log('🔄 Starting comprehensive fix...');
    
    // Step 1: Add missing categories
    console.log('\n🏷️  Adding missing categories...');
    
    // Add Seafood category
    try {
      await client.query(
        'INSERT INTO meatbox.categories (name, icon, color, is_active) VALUES ($1, $2, $3, $4) ON CONFLICT (name) DO NOTHING',
        ['Seafood', '🦐', '#FF6B35', true]
      );
      console.log('✅ Added Seafood category');
    } catch (error) {
      console.log('ℹ️  Seafood category already exists or error:', error.message);
    }
    
    // Add Offal category
    try {
      await client.query(
        'INSERT INTO meatbox.categories (name, icon, color, is_active) VALUES ($1, $2, $3, $4) ON CONFLICT (name) DO NOTHING',
        ['Offal', '🫀', '#8B4513', true]
      );
      console.log('✅ Added Offal category');
    } catch (error) {
      console.log('ℹ️  Offal category already exists or error:', error.message);
    }
    
    // Step 2: Get category IDs
    const categoriesResult = await client.query('SELECT id, name FROM meatbox.categories ORDER BY id');
    const categories = {};
    categoriesResult.rows.forEach(cat => {
      categories[cat.name] = cat.id;
    });
    
    console.log('\n📊 Available categories:');
    console.table(categoriesResult.rows);
    
    // Step 3: Update product categories
    console.log('\n🔄 Updating product categories...');
    
    // Update Goat Liver products to Offal category
    const goatLiverIds = [12, 17, 22];
    for (const id of goatLiverIds) {
      try {
        const result = await client.query(
          'UPDATE meatbox.products SET category_id = $1 WHERE id = $2',
          [categories['Offal'], id]
        );
        if (result.rowCount > 0) {
          console.log(`✅ Updated Goat Liver (ID: ${id}) to Offal category`);
        }
      } catch (error) {
        console.error(`❌ Error updating Goat Liver ID ${id}:`, error.message);
      }
    }
    
    // Update Prawns Medium products to Seafood category
    const prawnsIds = [11, 16, 21];
    for (const id of prawnsIds) {
      try {
        const result = await client.query(
          'UPDATE meatbox.products SET category_id = $1 WHERE id = $2',
          [categories['Seafood'], id]
        );
        if (result.rowCount > 0) {
          console.log(`✅ Updated Prawns Medium (ID: ${id}) to Seafood category`);
        }
      } catch (error) {
        console.error(`❌ Error updating Prawns Medium ID ${id}:`, error.message);
      }
    }
    
    // Step 4: Update images with new Freepik images
    console.log('\n📸 Updating images with new Freepik images...');
    for (const product of newImageMappings) {
      try {
        const result = await client.query(
          'UPDATE meatbox.products SET image_url = $1 WHERE id = $2',
          [product.image_url, product.id]
        );
        
        if (result.rowCount > 0) {
          console.log(`✅ Updated image for ${product.name} (ID: ${product.id})`);
        } else {
          console.log(`⚠️  No product found with ID ${product.id}: ${product.name}`);
        }
      } catch (error) {
        console.error(`❌ Error updating product ID ${product.id}:`, error.message);
      }
    }
    
    // Step 5: Fix duplicates in bestsellers
    console.log('\n🔄 Fixing duplicates in bestsellers...');
    
    // First, let's see what we have
    const bestsellersResult = await client.query(
      `SELECT p.id, p.name, c.name as category_name, p.is_bestseller 
       FROM meatbox.products p 
       JOIN meatbox.categories c ON p.category_id = c.id 
       WHERE p.is_bestseller = true 
       ORDER BY p.id`
    );
    
    console.log('\n📊 Current bestsellers:');
    console.table(bestsellersResult.rows);
    
    // Remove duplicates by keeping only the first occurrence of each product name
    const seenNames = new Set();
    const duplicatesToRemove = [];
    
    for (const product of bestsellersResult.rows) {
      if (seenNames.has(product.name)) {
        duplicatesToRemove.push(product.id);
      } else {
        seenNames.add(product.name);
      }
    }
    
    if (duplicatesToRemove.length > 0) {
      console.log(`\n🗑️  Removing ${duplicatesToRemove.length} duplicate bestsellers...`);
      
      for (const id of duplicatesToRemove) {
        try {
          await client.query(
            'UPDATE meatbox.products SET is_bestseller = false WHERE id = $1',
            [id]
          );
          console.log(`✅ Removed duplicate bestseller (ID: ${id})`);
        } catch (error) {
          console.error(`❌ Error removing duplicate ID ${id}:`, error.message);
        }
      }
    } else {
      console.log('✅ No duplicates found in bestsellers');
    }
    
    // Step 6: Verify final state
    console.log('\n🔍 Verifying final state...');
    
    const finalBestsellers = await client.query(
      `SELECT p.id, p.name, c.name as category_name, p.is_bestseller 
       FROM meatbox.products p 
       JOIN meatbox.categories c ON p.category_id = c.id 
       WHERE p.is_bestseller = true 
       ORDER BY p.id`
    );
    
    const finalProducts = await client.query(
      `SELECT p.id, p.name, c.name as category_name, p.image_url 
       FROM meatbox.products p 
       JOIN meatbox.categories c ON p.category_id = c.id 
       ORDER BY p.id`
    );
    
    console.log('\n📊 Final bestsellers (no duplicates):');
    console.table(finalBestsellers.rows);
    
    console.log('\n📊 All products with updated categories and images:');
    console.table(finalProducts.rows.map(p => ({
      id: p.id,
      name: p.name,
      category: p.category_name,
      has_image: !!p.image_url
    })));
    
    console.log('\n✅ Comprehensive fix completed!');
    console.log('\n📝 Summary:');
    console.log('🦐 Prawns Medium: 3 different Freepik images + Seafood category');
    console.log('🫀 Goat Liver: 3 different Freepik images + Offal category');
    console.log('🏷️  Categories: Added Seafood and Offal categories');
    console.log('🗑️  Duplicates: Removed from bestsellers');
    
  } catch (error) {
    console.error('❌ Error in comprehensive fix:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

// Run the fix
comprehensiveFix().catch(console.error);

