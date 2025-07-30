// Test CORS and API connectivity
const axios = require('axios');

async function testCORS() {
  console.log('🧪 Testing CORS and API connectivity...\\n');

  const baseURL = 'http://localhost:5000';
  
  // Test 1: Health endpoint
  console.log('📋 Testing health endpoint:');
  try {
    const healthResponse = await axios.get(`${baseURL}/health`);
    console.log('✅ Health endpoint working:', healthResponse.data);
  } catch (error) {
    console.log('❌ Health endpoint failed:', error.message);
    return;
  }

  // Test 2: CORS preflight
  console.log('\\n📋 Testing CORS preflight:');
  try {
    const corsResponse = await axios.options(`${baseURL}/api/ai/chat`, {
      headers: {
        'Origin': 'http://localhost:8080',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Content-Type, Authorization'
      }
    });
    console.log('✅ CORS preflight working:', corsResponse.headers);
  } catch (error) {
    console.log('❌ CORS preflight failed:', error.message);
  }

  // Test 3: Login and chat with proper headers
  console.log('\\n📋 Testing authenticated chat:');
  try {
    // Login first
    const loginResponse = await axios.post(`${baseURL}/api/auth/login`, {
      email: 'test@example.com',
      password: 'Test123!'
    });
    
    const token = loginResponse.data.tokens.access_token;
    console.log('✅ Login successful, token received');
    
    // Test chat with proper headers
    const chatResponse = await axios.post(`${baseURL}/api/ai/chat`, {
      message: 'Hello'
    }, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Origin': 'http://localhost:8080'
      }
    });
    
    console.log('✅ Chat endpoint working:', chatResponse.data);
  } catch (error) {
    console.log('❌ Chat test failed:', error.response?.data || error.message);
  }
}

testCORS(); 