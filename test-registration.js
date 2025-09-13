const axios = require('axios');

const testRegistration = async () => {
  console.log('🧪 Testing User Registration');
  console.log('============================');

  const API_URL = 'http://192.168.31.15:3000/api';
  
  const testUser = {
    full_name: 'Test User',
    email: 'testuser@meatbox.com',
    phone: '9876543210',
    password: 'Test123!@#'
  };

  try {
    console.log('\n📝 Testing registration with:');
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
      }
      
    } else {
      console.log('❌ Registration Failed:', response.data.message);
    }

  } catch (error) {
    if (error.response?.status === 409) {
      console.log('ℹ️ User already exists (expected for repeated tests)');
      
      // Test login instead
      console.log('\n🔐 Testing login with existing user...');
      try {
        const loginResponse = await axios.post(`${API_URL}/auth/login`, {
          email: testUser.email,
          password: testUser.password
        });
        
        if (loginResponse.data.success) {
          console.log('✅ Login Successful!');
          console.log('Token:', loginResponse.data.data.token ? 'Generated' : 'Not generated');
        }
      } catch (loginError) {
        console.log('❌ Login Failed:', loginError.response?.data?.message || loginError.message);
      }
    } else {
      console.log('❌ Registration Error:', error.response?.data?.message || error.message);
    }
  }
};

testRegistration();
