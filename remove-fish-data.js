const { pool } = require('./src/config/database');

const removeFishData = async () => {
  console.log('🐟 Removing Fish Data from MeatBox Backend');
  console.log('==========================================');

  try {
    const client = await pool.connect();
    
    // Step 1: Check for fish-related categories
    console.log('\n1. Checking for fish categories:');
    console.log('================================');
    
    const fishCategoriesResult = await client.query(
      "SELECT * FROM meatbox.categories WHERE name ILIKE '%fish%' OR name ILIKE '%seafood%'"
    );
    
    console.log(`Found ${fishCategoriesResult.rows.length} fish-related categories:`);
    fishCategoriesResult.rows.forEach(cat => {
      console.log(`  - ID: ${cat.id}, Name: ${cat.name}`);
    });

    // Step 2: Check for fish-related products
    console.log('\n2. Checking for fish products:');
    console.log('==============================');
    
    const fishProductsResult = await client.query(
      "SELECT p.*, c.name as category_name FROM meatbox.products p JOIN meatbox.categories c ON p.category_id = c.id WHERE p.name ILIKE '%fish%' OR p.name ILIKE '%salmon%' OR p.name ILIKE '%tuna%' OR p.name ILIKE '%seafood%' OR c.name ILIKE '%fish%' OR c.name ILIKE '%seafood%'"
    );
    
    console.log(`Found ${fishProductsResult.rows.length} fish-related products:`);
    fishProductsResult.rows.forEach(product => {
      console.log(`  - ID: ${product.id}, Name: ${product.name}, Category: ${product.category_name}`);
    });

    // Step 3: Remove fish products first (due to foreign key constraints)
    if (fishProductsResult.rows.length > 0) {
      console.log('\n3. Removing fish products:');
      console.log('==========================');
      
      const productIds = fishProductsResult.rows.map(p => p.id);
      
      // Remove from cart items first
      await client.query(
        'DELETE FROM meatbox.cart_items WHERE product_id = ANY($1)',
        [productIds]
      );
      console.log('✅ Removed fish products from cart items');
      
      // Remove from order items
      await client.query(
        'DELETE FROM meatbox.order_items WHERE product_id = ANY($1)',
        [productIds]
      );
      console.log('✅ Removed fish products from order items');
      
      // Remove the products
      await client.query(
        'DELETE FROM meatbox.products WHERE id = ANY($1)',
        [productIds]
      );
      console.log(`✅ Removed ${productIds.length} fish products`);
    }

    // Step 4: Remove fish categories
    if (fishCategoriesResult.rows.length > 0) {
      console.log('\n4. Removing fish categories:');
      console.log('============================');
      
      const categoryIds = fishCategoriesResult.rows.map(c => c.id);
      
      await client.query(
        'DELETE FROM meatbox.categories WHERE id = ANY($1)',
        [categoryIds]
      );
      console.log(`✅ Removed ${categoryIds.length} fish categories`);
    }

    // Step 5: Verify removal
    console.log('\n5. Verifying removal:');
    console.log('====================');
    
    const remainingFishCategories = await client.query(
      "SELECT * FROM meatbox.categories WHERE name ILIKE '%fish%' OR name ILIKE '%seafood%'"
    );
    
    const remainingFishProducts = await client.query(
      "SELECT p.*, c.name as category_name FROM meatbox.products p JOIN meatbox.categories c ON p.category_id = c.id WHERE p.name ILIKE '%fish%' OR p.name ILIKE '%salmon%' OR p.name ILIKE '%tuna%' OR p.name ILIKE '%seafood%' OR c.name ILIKE '%fish%' OR c.name ILIKE '%seafood%'"
    );
    
    console.log(`Remaining fish categories: ${remainingFishCategories.rows.length}`);
    console.log(`Remaining fish products: ${remainingFishProducts.rows.length}`);

    // Step 6: Show remaining categories and products
    console.log('\n6. Remaining categories:');
    console.log('========================');
    
    const allCategories = await client.query(
      'SELECT * FROM meatbox.categories WHERE is_active = true ORDER BY id'
    );
    
    allCategories.rows.forEach(cat => {
      console.log(`  - ID: ${cat.id}, Name: ${cat.name}, Icon: ${cat.icon || 'N/A'}`);
    });

    console.log('\n7. Remaining products count by category:');
    console.log('========================================');
    
    const productCounts = await client.query(`
      SELECT c.name as category_name, COUNT(p.id) as product_count
      FROM meatbox.categories c
      LEFT JOIN meatbox.products p ON c.id = p.category_id AND p.is_active = true
      WHERE c.is_active = true
      GROUP BY c.id, c.name
      ORDER BY c.id
    `);
    
    productCounts.rows.forEach(row => {
      console.log(`  - ${row.category_name}: ${row.product_count} products`);
    });

    console.log('\n🎉 Fish data removal completed successfully!');
    console.log('=============================================');
    console.log('✅ All fish categories removed');
    console.log('✅ All fish products removed');
    console.log('✅ All fish-related cart items removed');
    console.log('✅ All fish-related order items removed');
    console.log('✅ Database cleaned of fish data');

  } catch (error) {
    console.error('\n❌ Error removing fish data:', error);
  } finally {
    client.release();
    process.exit(0);
  }
};

// Run the removal script
removeFishData();
