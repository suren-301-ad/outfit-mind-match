const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

async function testWardrobeUpload() {
  try {
    console.log('🧪 Testing complete wardrobe upload process...');
    
    // Check if there's a test image in the uploads directory
    const testImagePath = path.join(__dirname, 'uploads', 'clothing');
    const files = fs.readdirSync(testImagePath).filter(file => 
      file.endsWith('.jpg') || file.endsWith('.png') || file.endsWith('.jpeg')
    );
    
    if (files.length === 0) {
      console.log('❌ No test images found in uploads/clothing directory');
      return;
    }
    
    const testImage = files[0];
    const imagePath = path.join(testImagePath, testImage);
    const imageBuffer = fs.readFileSync(imagePath);
    
    console.log(`📸 Using test image: ${testImage}`);
    console.log(`📏 Image size: ${(imageBuffer.length / (1024 * 1024)).toFixed(2)} MB`);
    
    // Create form data for wardrobe upload
    const formData = new FormData();
    formData.append('image', imageBuffer, {
      filename: testImage,
      contentType: 'image/jpeg'
    });
    
    // Add sample clothing data
    formData.append('name', 'Test Clothing Item');
    formData.append('category', 'shirt');
    formData.append('color', 'blue');
    formData.append('style', 'casual');
    formData.append('season', 'summer');
    
    console.log('\n🚀 Testing wardrobe upload endpoint...');
    console.log('📍 Endpoint: http://localhost:5000/api/wardrobe/add');
    
    // Test the wardrobe upload endpoint
    const response = await axios.post('http://localhost:5000/api/wardrobe/add', formData, {
      headers: {
        ...formData.getHeaders(),
        'Content-Type': 'multipart/form-data'
      },
      timeout: 30000 // 30 second timeout
    });
    
    console.log('\n✅ Wardrobe upload successful!');
    console.log('📊 Response:', JSON.stringify(response.data, null, 2));
    
    // Check if the processed image and thumbnail were created
    if (response.data.imageUrl) {
      console.log('\n🖼️ Image URLs:');
      console.log(`  Original: ${response.data.imageUrl}`);
      console.log(`  Thumbnail: ${response.data.thumbnailUrl}`);
      
      if (response.data.backgroundRemovedUrl) {
        console.log(`  Processed: ${response.data.backgroundRemovedUrl}`);
      }
    }
    
    // Check if files were actually created
    const uploadsDir = path.join(__dirname, 'uploads', 'clothing');
    const thumbnailsDir = path.join(__dirname, 'uploads', 'clothing', 'thumbnails');
    const processedDir = path.join(__dirname, 'uploads', 'clothing', 'processed');
    
    console.log('\n📁 Checking created files:');
    
    if (fs.existsSync(uploadsDir)) {
      const files = fs.readdirSync(uploadsDir);
      console.log(`  Uploads directory: ${files.length} files`);
    }
    
    if (fs.existsSync(thumbnailsDir)) {
      const thumbnails = fs.readdirSync(thumbnailsDir);
      console.log(`  Thumbnails directory: ${thumbnails.length} files`);
    }
    
    if (fs.existsSync(processedDir)) {
      const processed = fs.readdirSync(processedDir);
      console.log(`  Processed directory: ${processed.length} files`);
    }
    
  } catch (error) {
    console.error('\n❌ Wardrobe upload failed:');
    if (error.response) {
      console.error(`  Status: ${error.response.status}`);
      console.error(`  Data: ${JSON.stringify(error.response.data, null, 2)}`);
    } else {
      console.error(`  Error: ${error.message}`);
    }
  }
}

testWardrobeUpload(); 