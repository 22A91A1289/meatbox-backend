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

// New Freepik images for goat liver and prawns with more variety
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

// Category corrections
const categoryCorrections = [
  { id: 12, correct_category: 'Offal' },
  { id: 17, correct_category: 'Offal' },
  { id: 22, correct_category: 'Offal' },
  { id: 11, correct_category: 'Seafood' },
  { id: 16, correct_category: 'Seafood' },
  { id: 21, correct_category: 'Seafood' }
];

async function fixDuplicatesAndImages() {
  const client = await pool.connect();
  
  try {
    console.log('🔄 Fixing duplicates and updating images...');
    
    // Step 1: Update images with new Freepik images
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
    
    // Step 2: Fix category assignments
    console.log('\n🏷️  Fixing category assignments...');
    for (const correction of categoryCorrections) {
      try {
        const result = await client.query(
          'UPDATE meatbox.products SET category_name = $1 WHERE id = $2',
          [correction.correct_category, correction.id]
        );
        
        if (result.rowCount > 0) {
          console.log(`✅ Fixed category for ${correction.correct_category} (ID: ${correction.id})`);
        } else {
          console.log(`⚠️  No product found with ID ${correction.id}`);
        }
      } catch (error) {
        console.error(`❌ Error fixing category for ID ${correction.id}:`, error.message);
      }
    }
    
    // Step 3: Remove duplicates from bestsellers
    console.log('\n🔄 Removing duplicates from bestsellers...');
    
    // First, let's see what we have
    const bestsellersResult = await client.query(
      'SELECT id, name, category_name, is_bestseller FROM meatbox.products WHERE is_bestseller = true ORDER BY id'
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
    
    // Step 4: Verify final state
    console.log('\n🔍 Verifying final state...');
    
    const finalBestsellers = await client.query(
      'SELECT id, name, category_name, is_bestseller FROM meatbox.products WHERE is_bestseller = true ORDER BY id'
    );
    
    const finalProducts = await client.query(
      'SELECT id, name, category_name, image_url FROM meatbox.products ORDER BY id'
    );
    
    console.log('\n📊 Final bestsellers (no duplicates):');
    console.table(finalBestsellers.rows);
    
    console.log('\n📊 All products with updated images:');
    console.table(finalProducts.rows.map(p => ({
      id: p.id,
      name: p.name,
      category: p.category_name,
      has_image: !!p.image_url
    })));
    
    console.log('\n✅ Duplicate removal and image updates completed!');
    console.log('\n📝 Summary:');
    console.log('🦐 Prawns Medium: 3 different Freepik images');
    console.log('🫀 Goat Liver: 3 different Freepik images');
    console.log('🏷️  Categories: Fixed to correct categories');
    console.log('🗑️  Duplicates: Removed from bestsellers');
    
  } catch (error) {
    console.error('❌ Error fixing duplicates and images:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

// Run the fix
fixDuplicatesAndImages().catch(console.error);

