const axios = require('axios');

const testFreshUser = async () => {
  console.log('🧪 Testing Fresh User Registration');
  console.log('==================================');

  const API_URL = 'http://192.168.31.15:3000/api';
  
  // Generate unique email and phone
  const timestamp = Date.now();
  const testUser = {
    full_name: 'Fresh Test User',
    email: `testuser${timestamp}@meatbox.com`,
    phone: `9876543${timestamp.toString().slice(-3)}`,
    password: 'Test123!@#'
  };

  try {
    console.log('\n📝 Testing registration with fresh user:');
    console.log('Name:', testUser.full_name);
    console.log('Email:', testUser.email);
    console.log('Phone:', testUser.phone);

    const response = await axios.post(`${API_URL}/auth/register`, testUser);
    
    if (response.data.success) {
      console.log('\n✅ Registration Successful!');
      console.log('User ID:', response.data.data.user.id);
      console.log('Token:', response.data.data.token ? 'Generated' : 'Not generated');
      
      // Test login with the same credentials
      console.log('\n🔐 Testing login...');
      const loginResponse = await axios.post(`${API_URL}/auth/login`, {
        email: testUser.email,
        password: testUser.password
      });
      
      if (loginResponse.data.success) {
        console.log('✅ Login Successful!');
        console.log('Token:', loginResponse.data.data.token ? 'Generated' : 'Not generated');
        console.log('\n🎉 Complete Registration & Login Flow Working!');
      } else {
        console.log('❌ Login Failed:', loginResponse.data.message);
      }
      
    } else {
      console.log('❌ Registration Failed:', response.data.message);
    }

  } catch (error) {
    console.log('❌ Registration Error:', error.response?.data?.message || error.message);
    if (error.response?.data) {
      console.log('Full error response:', JSON.stringify(error.response.data, null, 2));
    }
  }
};

testFreshUser();
