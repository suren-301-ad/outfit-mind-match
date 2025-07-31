const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

async function testThumbnailFromProcessedImage() {
  try {
    console.log('🧪 Testing thumbnail creation from processed image...');
    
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
    
    console.log('📸 Using test image:', testImage);
    
    // Create form data for wardrobe upload
    const formData = new FormData();
    formData.append('image', imageBuffer, {
      filename: testImage,
      contentType: 'image/jpeg'
    });
    
    // Add some basic clothing data
    formData.append('name', 'Test Clothing Item');
    formData.append('category', 'tops');
    formData.append('primary_color', 'blue');
    formData.append('style_tags', JSON.stringify(['casual', 'comfortable']));
    
    console.log('🚀 Sending request to wardrobe upload endpoint...');
    
    // Test the wardrobe upload endpoint
    const response = await axios.post(
      'http://localhost:5000/api/wardrobe/add',
      formData,
      {
        headers: {
          ...formData.getHeaders(),
          'Authorization': 'Bearer YOUR_TEST_TOKEN' // You'll need to add a valid token
        },
        timeout: 60000 // 60 second timeout for image processing
      }
    );
    
    console.log('✅ Upload Response Status:', response.status);
    console.log('📊 Upload Response Data:', {
      success: response.data?.success,
      message: response.data?.message,
      item: response.data?.item ? {
        id: response.data.item.id,
        name: response.data.item.name,
        imageUrl: response.data.item.image_url,
        thumbnailUrl: response.data.item.thumbnail_url,
        backgroundRemovedUrl: response.data.item.background_removed_url
      } : null
    });
    
    if (response.data?.success && response.data?.item) {
      console.log('🎉 Wardrobe upload successful!');
      console.log('📸 Thumbnail URL:', response.data.item.thumbnail_url);
      console.log('🎨 Background removed URL:', response.data.item.background_removed_url);
      
      // Check if thumbnail file exists
      if (response.data.item.thumbnail_url) {
        const thumbnailPath = path.join(__dirname, 'uploads', 'clothing', 'thumbnails', path.basename(response.data.item.thumbnail_url));
        if (fs.existsSync(thumbnailPath)) {
          console.log('✅ Thumbnail file created successfully');
          
          // Check file size to verify it's not empty
          const stats = fs.statSync(thumbnailPath);
          console.log('📏 Thumbnail file size:', stats.size, 'bytes');
          
          if (stats.size > 0) {
            console.log('✅ Thumbnail file is valid and contains data');
          } else {
            console.log('⚠️ Thumbnail file is empty');
          }
        } else {
          console.log('❌ Thumbnail file not found');
        }
      }
    } else {
      console.log('⚠️ Upload completed but response format might be unexpected');
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    
    if (error.response) {
      console.log('📊 Error Response:', {
        status: error.response.status,
        data: error.response.data
      });
    }
  }
}

// Run the test
testThumbnailFromProcessedImage(); 