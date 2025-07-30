const { GoogleGenerativeAI } = require('@google/generative-ai');

// Test Gemini API integration
async function testGemini() {
  try {
    // Check if API key is set
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.log('❌ GEMINI_API_KEY not found in environment variables');
      console.log('Please set GEMINI_API_KEY in your .env file');
      return;
    }

    console.log('🔑 API Key found, testing Gemini connection...');

    // Initialize Gemini
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

    // Test simple message
    const prompt = "Hello! I'm a fashion assistant. Can you give me a quick tip about styling a white shirt?";
    
    console.log('📤 Sending test message...');
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    console.log('✅ Gemini API is working!');
    console.log('📝 Response:', text.substring(0, 200) + '...');
    
  } catch (error) {
    console.error('❌ Gemini API test failed:', error.message);
    if (error.message.includes('API_KEY')) {
      console.log('💡 Make sure your GEMINI_API_KEY is valid');
    }
  }
}

// Run the test
testGemini(); 