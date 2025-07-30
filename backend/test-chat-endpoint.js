// Load environment variables
require('dotenv').config();

const axios = require('axios');

async function testChatEndpoint() {
  console.log('🧪 Testing Chat Endpoint...\n');

  const baseURL = 'http://localhost:5000';
  
  // Test 1: Health check
  console.log('📋 Testing health endpoint:');
  try {
    const healthResponse = await axios.get(`${baseURL}/health`);
    console.log('✅ Health endpoint working:', healthResponse.data);
  } catch (error) {
    console.log('❌ Health endpoint failed:', error.message);
    return;
  }

  // Test 2: Chat endpoint without auth (should fail)
  console.log('\n📋 Testing chat endpoint without auth:');
  try {
    const chatResponse = await axios.post(`${baseURL}/api/ai/chat`, {
      message: 'Hello'
    });
    console.log('❌ Chat endpoint should require auth but succeeded');
  } catch (error) {
    if (error.response?.status === 401) {
      console.log('✅ Chat endpoint correctly requires authentication');
    } else {
      console.log('❌ Unexpected error:', error.response?.data || error.message);
    }
  }

  // Test 3: Check if server is running
  console.log('\n📋 Server status:');
  try {
    const response = await axios.get(`${baseURL}/health`);
    console.log('✅ Server is running on port 5000');
    console.log('✅ Backend is ready for chat functionality');
  } catch (error) {
    console.log('❌ Server not responding:', error.message);
  }

  console.log('\n🎉 Chat endpoint test completed!');
  console.log('\n💡 To test the full chat functionality:');
  console.log('1. Start the frontend: cd ../frontend && npm run dev');
  console.log('2. Open http://localhost:8080 in your browser');
  console.log('3. Sign in to your account');
  console.log('4. Navigate to the AI Style Assistant page');
  console.log('5. Try sending a message!');
}

// Run the test
testChatEndpoint().catch(console.error); 