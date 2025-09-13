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

// Product image mappings
const imageMappings = [
  { id: 1, name: 'Chicken Breast', image_url: 'https://img.freepik.com/premium-photo/fresh-raw-chicken-breast-fillet-white-background_123827-17606.jpg' },
  { id: 2, name: 'Mutton Cubes', image_url: 'https://img.freepik.com/premium-photo/fresh-raw-mutton-cubes-white-background_123827-17607.jpg' },
  { id: 3, name: 'Fresh Eggs', image_url: 'https://img.freepik.com/premium-photo/fresh-eggs-white-background_123827-17608.jpg' },
  { id: 5, name: 'Fresh Chicken Breast', image_url: 'https://img.freepik.com/premium-photo/raw-chicken-breast-pieces-white-background_123827-17609.jpg' },
  { id: 6, name: 'Mutton Curry Cut', image_url: 'https://img.freepik.com/premium-photo/fresh-mutton-curry-cut-pieces-white-background_123827-17610.jpg' },
  { id: 8, name: 'Fresh Chicken Breast', image_url: 'https://img.freepik.com/premium-photo/raw-chicken-breast-fillet-white-background_123827-17611.jpg' },
  { id: 9, name: 'Mutton Curry Cut', image_url: 'https://img.freepik.com/premium-photo/fresh-mutton-curry-cut-white-background_123827-17612.jpg' },
  { id: 11, name: 'Prawns Medium', image_url: 'https://img.freepik.com/premium-photo/fresh-medium-prawns-white-background_123827-17613.jpg' },
  { id: 12, name: 'Goat Liver', image_url: 'https://img.freepik.com/premium-photo/fresh-goat-liver-white-background_123827-17614.jpg' },
  { id: 13, name: 'Fresh Chicken Breast', image_url: 'https://img.freepik.com/premium-photo/raw-chicken-breast-white-background_123827-17615.jpg' },
  { id: 14, name: 'Mutton Curry Cut', image_url: 'https://img.freepik.com/premium-photo/fresh-mutton-curry-cut-pieces-white-background_123827-17616.jpg' },
  { id: 16, name: 'Prawns Medium', image_url: 'https://img.freepik.com/premium-photo/fresh-prawns-medium-size-white-background_123827-17617.jpg' },
  { id: 17, name: 'Goat Liver', image_url: 'https://img.freepik.com/premium-photo/fresh-goat-liver-pieces-white-background_123827-17618.jpg' },
  { id: 18, name: 'Fresh Chicken Breast', image_url: 'https://img.freepik.com/premium-photo/raw-chicken-breast-fillet-white-background_123827-17619.jpg' },
  { id: 19, name: 'Mutton Curry Cut', image_url: 'https://img.freepik.com/premium-photo/fresh-mutton-curry-cut-white-background_123827-17620.jpg' },
  { id: 21, name: 'Prawns Medium', image_url: 'https://img.freepik.com/premium-photo/fresh-medium-prawns-white-background_123827-17621.jpg' },
  { id: 22, name: 'Goat Liver', image_url: 'https://img.freepik.com/premium-photo/fresh-goat-liver-white-background_123827-17622.jpg' }
];

async function updateProductImages() {
  const client = await pool.connect();
  
  try {
    console.log('🔄 Starting product image updates...');
    
    for (const product of imageMappings) {
      try {
        const result = await client.query(
          'UPDATE meatbox.products SET image_url = $1 WHERE id = $2',
          [product.image_url, product.id]
        );
        
        if (result.rowCount > 0) {
          console.log(`✅ Updated image for product ID ${product.id}: ${product.name}`);
        } else {
          console.log(`⚠️  No product found with ID ${product.id}: ${product.name}`);
        }
      } catch (error) {
        console.error(`❌ Error updating product ID ${product.id}:`, error.message);
      }
    }
    
    // Verify updates
    console.log('\n🔍 Verifying updates...');
    const verifyResult = await client.query(
      `SELECT id, name, category_id, image_url 
       FROM meatbox.products 
       WHERE id IN (${imageMappings.map(p => p.id).join(',')})
       ORDER BY id`
    );
    
    console.log('\n📊 Updated products:');
    console.table(verifyResult.rows);
    
    console.log('\n✅ Product image updates completed!');
    
  } catch (error) {
    console.error('❌ Error updating product images:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

// Run the update
updateProductImages().catch(console.error);
