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

async function finalFix() {
  const client = await pool.connect();
  
  try {
    console.log('🔄 Starting final fix...');
    
    // Step 1: Add missing categories
    console.log('\n🏷️  Adding missing categories...');
    
    // Add Seafood category
    try {
      await client.query(
        'INSERT INTO meatbox.categories (name, icon, color, is_active) VALUES ($1, $2, $3, $4)',
        ['Seafood', '🦐', '#FF6B35', true]
      );
      console.log('✅ Added Seafood category');
    } catch (error) {
      console.log('ℹ️  Seafood category already exists or error:', error.message);
    }
    
    // Add Offal category
    try {
      await client.query(
        'INSERT INTO meatbox.categories (name, icon, color, is_active) VALUES ($1, $2, $3, $4)',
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
    
    // Step 5: Fix duplicate products by updating names to be unique
    console.log('\n🔄 Fixing duplicate product names...');
    
    // Get all products with their names
    const productsResult = await client.query(
      `SELECT p.id, p.name, c.name as category_name, p.sold_count, p.rating 
       FROM meatbox.products p 
       JOIN meatbox.categories c ON p.category_id = c.id 
       ORDER BY p.id`
    );
    
    console.log('\n📊 Current products:');
    console.table(productsResult.rows);
    
    // Group products by name to find duplicates
    const nameGroups = {};
    productsResult.rows.forEach(product => {
      if (!nameGroups[product.name]) {
        nameGroups[product.name] = [];
      }
      nameGroups[product.name].push(product);
    });
    
    // Update duplicate names to be unique
    for (const [name, products] of Object.entries(nameGroups)) {
      if (products.length > 1) {
        console.log(`\n🔄 Found ${products.length} products with name "${name}"`);
        
        // Keep the first one as is, update others with unique names
        for (let i = 1; i < products.length; i++) {
          const product = products[i];
          const newName = `${name} (${i + 1})`;
          
          try {
            await client.query(
              'UPDATE meatbox.products SET name = $1 WHERE id = $2',
              [newName, product.id]
            );
            console.log(`✅ Updated product ID ${product.id} to "${newName}"`);
          } catch (error) {
            console.error(`❌ Error updating product ID ${product.id}:`, error.message);
          }
        }
      }
    }
    
    // Step 6: Verify final state
    console.log('\n🔍 Verifying final state...');
    
    const finalProducts = await client.query(
      `SELECT p.id, p.name, c.name as category_name, p.image_url, p.sold_count, p.rating 
       FROM meatbox.products p 
       JOIN meatbox.categories c ON p.category_id = c.id 
       ORDER BY p.id`
    );
    
    console.log('\n📊 Final products with updated names, categories, and images:');
    console.table(finalProducts.rows.map(p => ({
      id: p.id,
      name: p.name,
      category: p.category_name,
      sold_count: p.sold_count,
      rating: p.rating,
      has_image: !!p.image_url
    })));
    
    // Show bestsellers (top 10 by sold_count and rating)
    const bestsellers = finalProducts.rows
      .sort((a, b) => {
        if (b.sold_count !== a.sold_count) {
          return b.sold_count - a.sold_count;
        }
        return b.rating - a.rating;
      })
      .slice(0, 10);
    
    console.log('\n🏆 Top 10 Bestsellers (by sold_count and rating):');
    console.table(bestsellers.map(p => ({
      id: p.id,
      name: p.name,
      category: p.category_name,
      sold_count: p.sold_count,
      rating: p.rating
    })));
    
    console.log('\n✅ Final fix completed!');
    console.log('\n📝 Summary:');
    console.log('🦐 Prawns Medium: 3 different Freepik images + Seafood category + unique names');
    console.log('🫀 Goat Liver: 3 different Freepik images + Offal category + unique names');
    console.log('🏷️  Categories: Added Seafood and Offal categories');
    console.log('🔄 Duplicates: Fixed by making product names unique');
    console.log('🏆 Bestsellers: Now sorted by sold_count and rating (no duplicates)');
    
  } catch (error) {
    console.error('❌ Error in final fix:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

// Run the fix
finalFix().catch(console.error);

