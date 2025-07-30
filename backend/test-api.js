const axios = require('axios');

const BASE_URL = 'http://localhost:5000';

async function testAPI() {
  try {
    console.log('🧪 Testing Wearable API...\n');

    // Test 1: Health check
    console.log('1️⃣ Testing health endpoint...');
    try {
      const healthResponse = await axios.get(`${BASE_URL}/health`);
      console.log('✅ Health check passed:', healthResponse.data);
    } catch (error) {
      console.log('❌ Health check failed:', error.message);
      return;
    }

    // Test 2: Login to get token
    console.log('\n2️⃣ Testing login...');
    let token;
    try {
      const loginResponse = await axios.post(`${BASE_URL}/api/auth/login`, {
        email: 'test@wearable.ai',
        password: 'Test123!'
      });
      token = loginResponse.data.tokens.access_token;
      console.log('✅ Login successful, token received');
    } catch (error) {
      console.log('❌ Login failed:', error.response?.data || error.message);
      return;
    }

    // Test 3: Test AI Stylist message endpoint
    console.log('\n3️⃣ Testing AI Stylist message...');
    try {
      const stylistResponse = await axios.post(`${BASE_URL}/api/stylist/message`, {
        message: 'Hello! I need help with my outfit for a job interview tomorrow.'
      }, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      console.log('✅ AI Stylist message sent successfully');
      console.log('📝 Response:', stylistResponse.data.response.message);
      console.log('🆔 Session ID:', stylistResponse.data.sessionId);
    } catch (error) {
      console.log('❌ AI Stylist message failed:', error.response?.data || error.message);
    }

    // Test 4: Get user sessions
    console.log('\n4️⃣ Testing get sessions...');
    try {
      const sessionsResponse = await axios.get(`${BASE_URL}/api/stylist/sessions`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      console.log('✅ Sessions retrieved successfully');
      console.log('📊 Number of sessions:', sessionsResponse.data.sessions.length);
    } catch (error) {
      console.log('❌ Get sessions failed:', error.response?.data || error.message);
    }

    // Test 5: Generate outfit suggestions
    console.log('\n5️⃣ Testing outfit suggestions...');
    try {
      const suggestionsResponse = await axios.post(`${BASE_URL}/api/stylist/outfit-suggestions`, {
        occasion: 'business'
      }, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      console.log('✅ Outfit suggestions generated successfully');
      console.log('💡 Suggestion:', suggestionsResponse.data.suggestions.message);
    } catch (error) {
      console.log('❌ Outfit suggestions failed:', error.response?.data || error.message);
    }

    // Test 6: Get stylist stats
    console.log('\n6️⃣ Testing stylist stats...');
    try {
      const statsResponse = await axios.get(`${BASE_URL}/api/stylist/stats`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      console.log('✅ Stats retrieved successfully');
      console.log('📈 Stats:', statsResponse.data.stats);
    } catch (error) {
      console.log('❌ Get stats failed:', error.response?.data || error.message);
    }

    // Test 7: Get quick advice
    console.log('\n7️⃣ Testing quick advice...');
    try {
      const adviceResponse = await axios.post(`${BASE_URL}/api/stylist/quick-advice`, {
        question: 'How can I style a white t-shirt for a casual office look?'
      }, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      console.log('✅ Quick advice generated successfully');
      console.log('💡 Advice:', adviceResponse.data.advice.message);
    } catch (error) {
      console.log('❌ Quick advice failed:', error.response?.data || error.message);
    }

    // Test 8: Get trending topics
    console.log('\n8️⃣ Testing trending topics...');
    try {
      const topicsResponse = await axios.get(`${BASE_URL}/api/stylist/trending-topics`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      console.log('✅ Trending topics retrieved successfully');
      console.log('🔥 Topics:', topicsResponse.data.topics);
    } catch (error) {
      console.log('❌ Trending topics failed:', error.response?.data || error.message);
    }

    console.log('\n🎉 API testing completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the test
testAPI(); 