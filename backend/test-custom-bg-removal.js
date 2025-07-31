const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

async function testCustomBackgroundRemoval() {
  const apiEndpoint = 'http://localhost:8000';
  
  try {
    console.log('🧪 Testing custom background removal API...');
    console.log('📍 API Endpoint:', apiEndpoint);
    
    // Check if there's a test image in the uploads directory
    const testImagePath = path.join(__dirname, 'uploads', 'clothing');
    const files = fs.readdirSync(testImagePath).filter(file => 
      file.endsWith('.jpg') || file.endsWith('.png') || file.endsWith('.jpeg')
    );
    
    if (files.length === 0) {
      console.log('❌ No test images found in uploads/clothing directory');
      console.log('💡 Please add a test image to uploads/clothing/ and run this test again');
      return;
    }
    
    const testImage = files[0];
    const imagePath = path.join(testImagePath, testImage);
    const imageBuffer = fs.readFileSync(imagePath);
    
    console.log('📸 Using test image:', testImage);
    
    // Create form data
    const formData = new FormData();
    formData.append('file', imageBuffer, {
      filename: testImage,
      contentType: 'image/jpeg'
    });
    
    console.log('🚀 Sending request to custom API...');
    
    // Test the API
    const response = await axios.post(
      `${apiEndpoint}/remove-background`,
      formData,
      {
        headers: {
          ...formData.getHeaders()
        },
        timeout: 30000 // 30 second timeout
      }
    );
    
    console.log('✅ API Response Status:', response.status);
    console.log('📊 API Response Data:', {
      success: response.data?.success,
      hasImage: !!response.data?.image,
      hasProcessedUrl: !!response.data?.processed_image_url,
      responseKeys: Object.keys(response.data || {})
    });
    
    if (response.data?.success || response.data?.image) {
      console.log('🎉 Background removal API is working correctly!');
      
      // Save the processed image if it's base64
      if (response.data?.image) {
        const processedPath = path.join(__dirname, 'uploads', 'clothing', 'processed', `test_processed_${Date.now()}.png`);
        const imageData = response.data.image;
        const buffer = Buffer.from(imageData, 'base64');
        fs.writeFileSync(processedPath, buffer);
        console.log('💾 Saved processed image to:', processedPath);
      }
    } else {
      console.log('⚠️ API responded but format might be unexpected');
      console.log('📝 Expected format: { success: true, image: "base64" } or { processed_image_url: "..." }');
    }
    
  } catch (error) {
    console.error('❌ API test failed:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('💡 Make sure your custom background removal API is running on port 8000');
      console.log('💡 Start it with: uvicorn your_app:app --host 0.0.0.0 --port 8000');
    }
    
    if (error.response) {
      console.log('📊 Error Response:', {
        status: error.response.status,
        data: error.response.data
      });
    }
  }
}

// Run the test
testCustomBackgroundRemoval(); 