// Load environment variables
require('dotenv').config();

const { GoogleAIStudioService } = require('./dist/services/GoogleAIStudioService');

async function testGoogleAIStudio() {
  console.log('🧪 Testing Google AI Studio Integration...\n');

  const googleAIStudio = new GoogleAIStudioService();

  // Test 1: Check configuration
  console.log('📋 Configuration Check:');
  console.log(`   API Key configured: ${process.env.GOOGLE_AI_STUDIO_API_KEY ? '✅ Yes' : '❌ No'}`);
  console.log(`   Vision Model: ${process.env.VISION_MODEL_NAME || 'gemini-1.5-pro'}`);
  console.log(`   Text Model: ${process.env.TEXT_MODEL_NAME || 'gemini-1.5-pro'}`);
  console.log(`   Endpoint: ${process.env.GOOGLE_AI_STUDIO_ENDPOINT || 'https://generativelanguage.googleapis.com'}\n`);

  if (!process.env.GOOGLE_AI_STUDIO_API_KEY) {
    console.log('⚠️  No API key configured. Tests will use fallback responses.\n');
  }

  // Test 2: Test text generation
  console.log('💬 Testing Text Generation:');
  try {
    const textResult = await googleAIStudio.generateStylingAdvice(
      "What should I wear for a job interview?",
      {
        userStyle: 'business_casual',
        preferences: ['navy', 'black', 'white'],
        wardrobe: [
          { category: 'tops', primary_color: 'white' },
          { category: 'bottoms', primary_color: 'navy' },
          { category: 'shoes', primary_color: 'black' }
        ]
      }
    );

    console.log('✅ Text generation successful');
    console.log(`   Confidence: ${textResult.confidence}`);
    console.log(`   Processing time: ${textResult.processing_time}ms`);
    console.log(`   Response length: ${textResult.content.length} characters`);
    console.log(`   Suggestions: ${textResult.suggestions?.length || 0} items\n`);
  } catch (error) {
    console.log('❌ Text generation failed:', error.message);
  }

  // Test 3: Test outfit suggestions
  console.log('👔 Testing Outfit Suggestions:');
  try {
    const outfitResult = await googleAIStudio.generateOutfitSuggestions({
      userStyle: 'casual',
      preferences: ['blue', 'gray', 'white'],
      wardrobe: [
        { category: 'tops', primary_color: 'white', name: 'White T-shirt' },
        { category: 'bottoms', primary_color: 'blue', name: 'Blue Jeans' },
        { category: 'shoes', primary_color: 'white', name: 'White Sneakers' }
      ],
      weather: { temperature: 22, condition: 'sunny', humidity: 60 },
      occasion: 'casual daily'
    });

    console.log('✅ Outfit suggestions successful');
    console.log(`   Confidence: ${outfitResult.confidence}`);
    console.log(`   Processing time: ${outfitResult.processing_time}ms`);
    console.log(`   Response length: ${outfitResult.content.length} characters\n`);
  } catch (error) {
    console.log('❌ Outfit suggestions failed:', error.message);
  }

  // Test 4: Test vision analysis (with a sample image)
  console.log('🖼️  Testing Vision Analysis:');
  try {
    // Create a simple test image (1x1 pixel white image in base64)
    const testImageBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
    
    const visionResult = await googleAIStudio.analyzeClothingImage(testImageBase64);

    console.log('✅ Vision analysis successful');
    console.log(`   Confidence: ${visionResult.confidence}`);
    console.log(`   Processing time: ${visionResult.processing_time}ms`);
    console.log(`   Category: ${visionResult.tags.category}`);
    console.log(`   Colors: ${visionResult.tags.colors.join(', ')}`);
    console.log(`   Style tags: ${visionResult.tags.style_tags.join(', ')}\n`);
  } catch (error) {
    console.log('❌ Vision analysis failed:', error.message);
  }

  console.log('🎉 Google AI Studio integration test completed!');
}

// Run the test
testGoogleAIStudio().catch(console.error); 