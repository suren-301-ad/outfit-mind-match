// Load environment variables
require('dotenv').config();

const axios = require('axios');

async function testSimpleAI() {
  console.log('🧪 Testing Simple Google AI Studio Integration...\n');

  const apiKey = process.env.GOOGLE_AI_STUDIO_API_KEY;
  const endpoint = 'https://generativelanguage.googleapis.com';

  console.log('📋 Configuration Check:');
  console.log(`   API Key configured: ${apiKey ? '✅ Yes' : '❌ No'}`);
  console.log(`   Endpoint: ${endpoint}\n`);

  if (!apiKey) {
    console.log('❌ No API key configured');
    return;
  }

  // Test with gemini-1.5-pro (which should work)
  console.log('💬 Testing with gemini-1.5-pro:');
  try {
    const response = await axios.post(
      `${endpoint}/v1beta/models/gemini-1.5-pro:generateContent`,
      {
        contents: [{
          parts: [{
            text: "Hello! Please respond with 'AI is working!' if you can see this message."
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 100,
          topP: 0.8,
          topK: 40
        }
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        timeout: 10000
      }
    );

    const generatedText = response.data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (generatedText) {
      console.log('✅ gemini-1.5-pro is working!');
      console.log(`   Response: ${generatedText}`);
    } else {
      console.log('❌ No response generated');
    }
  } catch (error) {
    console.log('❌ gemini-1.5-pro failed:', error.response?.status, error.response?.statusText);
  }

  console.log('\n🎉 Simple AI test completed!');
}

// Run the test
testSimpleAI().catch(console.error); 