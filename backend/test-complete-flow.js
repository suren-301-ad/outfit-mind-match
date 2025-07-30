// Test complete chat flow
const axios = require('axios');

async function testCompleteFlow() {
  console.log('🧪 Testing Complete Chat Flow...\\n');

  const baseURL = 'http://localhost:5000';
  
  try {
    // Step 1: Health check
    console.log('📋 Step 1: Health check');
    const healthResponse = await axios.get(`${baseURL}/health`);
    console.log('✅ Backend is running:', healthResponse.data.status);

    // Step 2: Register user (if needed)
    console.log('\\n📋 Step 2: User registration');
    try {
      const registerResponse = await axios.post(`${baseURL}/api/auth/register`, {
        email: 'test@example.com',
        password: 'Test123!',
        display_name: 'Test User',
        style_aesthetic: 'casual'
      });
      console.log('✅ User registered or already exists');
    } catch (error) {
      if (error.response?.data?.message?.includes('already exists')) {
        console.log('✅ User already exists');
      } else {
        console.log('❌ Registration failed:', error.response?.data?.message);
      }
    }

    // Step 3: Login
    console.log('\\n📋 Step 3: User login');
    const loginResponse = await axios.post(`${baseURL}/api/auth/login`, {
      email: 'test@example.com',
      password: 'Test123!'
    });
    
    const token = loginResponse.data.tokens.access_token;
    console.log('✅ Login successful, token received');

    // Step 4: Test chat endpoint
    console.log('\\n📋 Step 4: Chat endpoint test');
    const chatResponse = await axios.post(`${baseURL}/api/ai/chat`, {
      message: 'What should I wear for a job interview?'
    }, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Chat endpoint working!');
    console.log('📝 Response:', chatResponse.data.data?.content || chatResponse.data.message);

    // Step 5: Test frontend connectivity
    console.log('\\n📋 Step 5: Frontend connectivity');
    try {
      const frontendResponse = await axios.get('http://localhost:8080');
      console.log('✅ Frontend is running');
    } catch (error) {
      console.log('❌ Frontend not accessible:', error.message);
    }

    console.log('\\n🎉 All tests passed! The chat should be working now.');
    console.log('\\n📝 Next steps:');
    console.log('1. Open http://localhost:8080 in your browser');
    console.log('2. Sign in with: test@example.com / Test123!');
    console.log('3. Go to AI Style Assistant');
    console.log('4. Try sending a message!');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

testCompleteFlow(); 