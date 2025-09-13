const { Pool } = require('pg');
require('dotenv').config();

// Database configuration (same as backend)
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

// Product-specific image mappings with more relevant images
const specificImageMappings = [
  // Chicken Breast - specific fillet image
  { id: 1, name: 'Chicken Breast', image_url: 'https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=400&h=400&fit=crop&crop=center' },
  
  // Mutton Cubes - specific cubed mutton image
  { id: 2, name: 'Mutton Cubes', image_url: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=400&h=400&fit=crop&crop=center' },
  
  // Fresh Eggs - specific eggs image
  { id: 3, name: 'Fresh Eggs', image_url: 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=400&h=400&fit=crop&crop=center' },
  
  // Fresh Chicken Breast - different angle/variation
  { id: 5, name: 'Fresh Chicken Breast', image_url: 'https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=400&h=400&fit=crop&crop=top' },
  
  // Mutton Curry Cut - specific curry cut pieces
  { id: 6, name: 'Mutton Curry Cut', image_url: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=400&h=400&fit=crop&crop=bottom' },
  
  // Fresh Chicken Breast - another variation
  { id: 8, name: 'Fresh Chicken Breast', image_url: 'https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=400&h=400&fit=crop&crop=left' },
  
  // Mutton Curry Cut - different variation
  { id: 9, name: 'Mutton Curry Cut', image_url: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=400&h=400&fit=crop&crop=right' },
  
  // Prawns Medium - specific prawns image
  { id: 11, name: 'Prawns Medium', image_url: 'https://images.unsplash.com/photo-1553909489-cd47e0ef937f?w=400&h=400&fit=crop&crop=center' },
  
  // Goat Liver - specific liver image
  { id: 12, name: 'Goat Liver', image_url: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=400&fit=crop&crop=center' },
  
  // Fresh Chicken Breast - another variation
  { id: 13, name: 'Fresh Chicken Breast', image_url: 'https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=400&h=400&fit=crop&crop=center&auto=format' },
  
  // Mutton Curry Cut - another variation
  { id: 14, name: 'Mutton Curry Cut', image_url: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=400&h=400&fit=crop&crop=center&auto=format' },
  
  // Prawns Medium - different variation
  { id: 16, name: 'Prawns Medium', image_url: 'https://images.unsplash.com/photo-1553909489-cd47e0ef937f?w=400&h=400&fit=crop&crop=top' },
  
  // Goat Liver - different variation
  { id: 17, name: 'Goat Liver', image_url: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=400&fit=crop&crop=top' },
  
  // Fresh Chicken Breast - another variation
  { id: 18, name: 'Fresh Chicken Breast', image_url: 'https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=400&h=400&fit=crop&crop=bottom' },
  
  // Mutton Curry Cut - another variation
  { id: 19, name: 'Mutton Curry Cut', image_url: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=400&h=400&fit=crop&crop=bottom' },
  
  // Prawns Medium - another variation
  { id: 21, name: 'Prawns Medium', image_url: 'https://images.unsplash.com/photo-1553909489-cd47e0ef937f?w=400&h=400&fit=crop&crop=bottom' },
  
  // Goat Liver - another variation
  { id: 22, name: 'Goat Liver', image_url: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=400&fit=crop&crop=bottom' }
];

async function updateSpecificImages() {
  const client = await pool.connect();
  
  try {
    console.log('🔄 Updating product images with specific, relevant images...');
    
    for (const product of specificImageMappings) {
      try {
        const result = await client.query(
          'UPDATE meatbox.products SET image_url = $1 WHERE id = $2',
          [product.image_url, product.id]
        );
        
        if (result.rowCount > 0) {
          console.log(`✅ Updated specific image for ${product.name} (ID: ${product.id})`);
        } else {
          console.log(`⚠️  No product found with ID ${product.id}: ${product.name}`);
        }
      } catch (error) {
        console.error(`❌ Error updating product ID ${product.id}:`, error.message);
      }
    }
    
    // Verify updates
    console.log('\n🔍 Verifying specific image updates...');
    const verifyResult = await client.query(
      `SELECT id, name, category_id, image_url 
       FROM meatbox.products 
       WHERE id IN (${specificImageMappings.map(p => p.id).join(',')})
       ORDER BY id`
    );
    
    console.log('\n📊 Updated products with specific images:');
    console.table(verifyResult.rows);
    
    console.log('\n✅ Product-specific image updates completed!');
    console.log('\n📝 Image Details:');
    console.log('🍗 Chicken Breast: Professional chicken fillet images');
    console.log('🥩 Mutton Cubes: Fresh mutton cube images');
    console.log('🥚 Fresh Eggs: Farm fresh egg images');
    console.log('🦐 Prawns Medium: Fresh prawn images');
    console.log('🫀 Goat Liver: Fresh liver images');
    
  } catch (error) {
    console.error('❌ Error updating product images:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

// Run the update
updateSpecificImages().catch(console.error);
