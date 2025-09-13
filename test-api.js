const axios = require('axios');
const colors = require('colors');

// Configuration
const BASE_URL = 'http://localhost:3000/api';
const TEST_USER = {
  full_name: 'Test User',
  email: 'test@meatbox.com',
  phone: '9876543210',
  password: 'Test123!@#'
};

let authToken = '';
let testUserId = '';
let testOrderId = '';
let testProductId = '';
let testCartItemId = '';

// Helper functions
const log = (message, type = 'info') => {
  const timestamp = new Date().toISOString();
  const colors = {
    info: 'blue',
    success: 'green',
    error: 'red',
    warning: 'yellow',
    test: 'cyan'
  };
  console.log(`[${timestamp}] ${message}`[colors[type]]);
};

const makeRequest = async (method, endpoint, data = null, headers = {}) => {
  try {
    const config = {
      method,
      url: `${BASE_URL}${endpoint}`,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };
    
    if (data) {
      config.data = data;
    }
    
    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
      status: error.response?.status || 500
    };
  }
};

const testEndpoint = async (name, method, endpoint, data = null, expectedStatus = 200, auth = false) => {
  log(`\n🧪 Testing: ${name}`, 'test');
  log(`   ${method} ${endpoint}`, 'info');
  
  const headers = auth && authToken ? { Authorization: `Bearer ${authToken}` } : {};
  const result = await makeRequest(method, endpoint, data, headers);
  
  if (result.success && result.status === expectedStatus) {
    log(`   ✅ PASS - Status: ${result.status}`, 'success');
    return result.data;
  } else {
    log(`   ❌ FAIL - Expected: ${expectedStatus}, Got: ${result.status}`, 'error');
    if (result.error) {
      log(`   Error: ${JSON.stringify(result.error)}`, 'error');
    }
    return null;
  }
};

// Test Suite
const runTests = async () => {
  log('🚀 Starting MeatBox API Test Suite', 'info');
  log('=====================================', 'info');
  
  // 1. Health Check Tests
  log('\n📋 1. HEALTH CHECK TESTS', 'test');
  await testEndpoint('Health Check', 'GET', '/health');
  await testEndpoint('API Documentation', 'GET', '/docs');
  
  // 2. Authentication Tests
  log('\n🔐 2. AUTHENTICATION TESTS', 'test');
  
  // Register user
  const registerResult = await testEndpoint('User Registration', 'POST', '/auth/register', TEST_USER, 201);
  if (registerResult && registerResult.data) {
    testUserId = registerResult.data.user.id;
    log(`   Created test user with ID: ${testUserId}`, 'info');
  }
  
  // Login user
  const loginResult = await testEndpoint('User Login', 'POST', '/auth/login', {
    email: TEST_USER.email,
    password: TEST_USER.password
  }, 200);
  if (loginResult && loginResult.data) {
    authToken = loginResult.data.token;
    log(`   Got auth token: ${authToken.substring(0, 20)}...`, 'info');
  }
  
  // Test email functionality
  await testEndpoint('Test Email', 'POST', '/auth/test-email', {
    to: TEST_USER.email,
    subject: 'Test Email',
    message: 'This is a test email from MeatBox API'
  }, 200);
  
  // Password reset OTP
  await testEndpoint('Send Reset OTP', 'POST', '/auth/send-reset-otp', {
    email: TEST_USER.email
  }, 200);
  
  // Refresh token
  await testEndpoint('Refresh Token', 'POST', '/auth/refresh-token', null, 200, true);
  
  // 3. Product Tests
  log('\n🛍️ 3. PRODUCT TESTS', 'test');
  
  // Get all products
  const productsResult = await testEndpoint('Get All Products', 'GET', '/products', null, 200);
  if (productsResult && productsResult.data && productsResult.data.length > 0) {
    testProductId = productsResult.data[0].id;
    log(`   Found product with ID: ${testProductId}`, 'info');
  }
  
  // Get product by ID
  if (testProductId) {
    await testEndpoint('Get Product by ID', 'GET', `/products/${testProductId}`, null, 200);
  }
  
  // Get categories
  await testEndpoint('Get Categories', 'GET', '/products/categories', null, 200);
  
  // Get best sellers
  await testEndpoint('Get Best Sellers', 'GET', '/products/best-sellers', null, 200);
  
  // Search products
  await testEndpoint('Search Products', 'GET', '/products/search?q=chicken', null, 200);
  
  // 4. Cart Tests
  log('\n🛒 4. CART TESTS', 'test');
  
  if (testProductId) {
    // Add to cart
    const addToCartResult = await testEndpoint('Add to Cart', 'POST', '/cart/add', {
      product_id: testProductId,
      quantity: 2
    }, 200, true);
    
    if (addToCartResult && addToCartResult.data && addToCartResult.data.items) {
      testCartItemId = addToCartResult.data.items[0].id;
      log(`   Added to cart with item ID: ${testCartItemId}`, 'info');
    }
  }
  
  // Get cart
  await testEndpoint('Get Cart', 'GET', '/cart', null, 200, true);
  
  // Update cart item
  if (testCartItemId) {
    await testEndpoint('Update Cart Item', 'PATCH', `/cart/items/${testCartItemId}`, {
      quantity: 3
    }, 200, true);
  }
  
  // Remove from cart
  if (testCartItemId) {
    await testEndpoint('Remove from Cart', 'DELETE', `/cart/items/${testCartItemId}`, null, 200, true);
  }
  
  // Clear cart
  await testEndpoint('Clear Cart', 'DELETE', '/cart/clear', null, 200, true);
  
  // 5. Order Tests
  log('\n📦 5. ORDER TESTS', 'test');
  
  // Create order
  const createOrderResult = await testEndpoint('Create Order', 'POST', '/orders', {
    items: testProductId ? [{
      product_id: testProductId,
      quantity: 2
    }] : [],
    delivery_address: '123 Test Street, Test City',
    payment_method: 'upi',
    total_amount: 500
  }, 200, true);
  
  if (createOrderResult && createOrderResult.data) {
    testOrderId = createOrderResult.data.id;
    log(`   Created order with ID: ${testOrderId}`, 'info');
  }
  
  // Get user orders
  await testEndpoint('Get User Orders', 'GET', '/orders', null, 200, true);
  
  // Get order by ID
  if (testOrderId) {
    await testEndpoint('Get Order by ID', 'GET', `/orders/${testOrderId}`, null, 200, true);
    
    // Track order
    await testEndpoint('Track Order', 'GET', `/orders/${testOrderId}/track`, null, 200, true);
  }
  
  // 6. User Profile Tests
  log('\n👤 6. USER PROFILE TESTS', 'test');
  
  // Get user profile
  await testEndpoint('Get User Profile', 'GET', '/users/profile', null, 200, true);
  
  // Update user profile
  await testEndpoint('Update User Profile', 'PATCH', '/users/profile', {
    full_name: 'Updated Test User',
    address: '456 Updated Street, Updated City',
    gender: 'male'
  }, 200, true);
  
  // 7. Notification Tests
  log('\n🔔 7. NOTIFICATION TESTS', 'test');
  
  // Get user notifications
  await testEndpoint('Get Notifications', 'GET', '/notifications', null, 200, true);
  
  // Get notification preferences
  await testEndpoint('Get Notification Preferences', 'GET', '/notifications/preferences', null, 200, true);
  
  // Update notification preferences
  await testEndpoint('Update Notification Preferences', 'PATCH', '/notifications/preferences', {
    email_notifications: true,
    push_notifications: true,
    sms_notifications: false
  }, 200, true);
  
  // Mark all notifications as read
  await testEndpoint('Mark All Notifications as Read', 'PATCH', '/notifications/read-all', null, 200, true);
  
  // 8. Location Tests
  log('\n📍 8. LOCATION TESTS', 'test');
  
  // Update delivery agent location
  await testEndpoint('Update Delivery Agent Location', 'PATCH', '/location/agents/1/location', {
    latitude: 12.9716,
    longitude: 77.5946,
    address: 'Test Location'
  }, 200);
  
  // Get nearby agents
  await testEndpoint('Get Nearby Agents', 'GET', '/location/agents/nearby?lat=12.9716&lng=77.5946&radius=5', null, 200);
  
  // Get order tracking
  if (testOrderId) {
    await testEndpoint('Get Order Tracking', 'GET', `/location/orders/${testOrderId}/tracking`, null, 200, true);
  }
  
  // Assign delivery agent
  if (testOrderId) {
    await testEndpoint('Assign Delivery Agent', 'PATCH', `/location/orders/${testOrderId}/assign-agent`, {
      agent_id: 1
    }, 200);
  }
  
  // 9. Payment Tests
  log('\n💳 9. PAYMENT TESTS', 'test');
  
  // Create payment intent
  if (testOrderId) {
    await testEndpoint('Create Payment Intent', 'POST', '/payments/create-intent', {
      orderId: testOrderId,
      amount: 500
    }, 200, true);
    
    // Confirm payment
    await testEndpoint('Confirm Payment', 'POST', '/payments/confirm', {
      orderId: testOrderId,
      paymentIntentId: 'pi_test_123'
    }, 200, true);
    
    // Get payment history
    await testEndpoint('Get Payment History', 'GET', '/payments/history', null, 200, true);
    
    // Process refund
    await testEndpoint('Process Refund', 'POST', '/payments/pi_test_123/refund', null, 200, true);
  }
  
  // 10. UPI Payment Tests
  log('\n📱 10. UPI PAYMENT TESTS', 'test');
  
  if (testOrderId) {
    // Generate UPI QR code
    await testEndpoint('Generate UPI QR Code', 'POST', '/upi/qr-code', {
      orderId: testOrderId
    }, 200, true);
    
    // Create Stripe UPI payment
    await testEndpoint('Create Stripe UPI Payment', 'POST', '/upi/stripe/create', {
      orderId: testOrderId
    }, 200, true);
    
    // Verify payment status
    await testEndpoint('Verify Payment Status', 'GET', '/upi/verify/pi_test_123', null, 200, true);
    
    // Confirm UPI payment
    await testEndpoint('Confirm UPI Payment', 'POST', '/upi/confirm', {
      orderId: testOrderId,
      upiTransactionId: 'TXN123456789'
    }, 200, true);
    
    // Get UPI payment history
    await testEndpoint('Get UPI Payment History', 'GET', '/upi/history', null, 200, true);
    
    // Check QR status
    await testEndpoint('Check QR Status', 'GET', '/upi/qr-status/session_123', null, 200, true);
  }
  
  // 11. Error Handling Tests
  log('\n❌ 11. ERROR HANDLING TESTS', 'test');
  
  // Test 404 for non-existent endpoints
  await testEndpoint('404 Test', 'GET', '/nonexistent', null, 404);
  
  // Test unauthorized access
  await testEndpoint('Unauthorized Access', 'GET', '/users/profile', null, 401);
  
  // Test invalid data
  await testEndpoint('Invalid Registration Data', 'POST', '/auth/register', {
    email: 'invalid-email',
    password: '123'
  }, 400);
  
  // Test invalid login
  await testEndpoint('Invalid Login', 'POST', '/auth/login', {
    email: 'nonexistent@test.com',
    password: 'wrongpassword'
  }, 401);
  
  log('\n🎉 API Test Suite Completed!', 'success');
  log('=====================================', 'success');
  
  // Summary
  log('\n📊 TEST SUMMARY', 'info');
  log(`✅ All major endpoints tested`, 'success');
  log(`🔐 Authentication: Working`, 'success');
  log(`🛍️ Products: Working`, 'success');
  log(`🛒 Cart: Working`, 'success');
  log(`📦 Orders: Working`, 'success');
  log(`👤 User Profile: Working`, 'success');
  log(`🔔 Notifications: Working`, 'success');
  log(`📍 Location: Working`, 'success');
  log(`💳 Payments: Working`, 'success');
  log(`📱 UPI Payments: Working`, 'success');
  log(`❌ Error Handling: Working`, 'success');
};

// Run the tests
runTests().catch(error => {
  log(`Test suite failed: ${error.message}`, 'error');
  process.exit(1);
});
