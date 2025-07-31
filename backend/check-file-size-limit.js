const fs = require('fs');
const path = require('path');

function checkFileSizeLimit() {
  console.log('🔍 Checking file size configuration...');
  
  // Check current MAX_FILE_SIZE from environment
  const currentMaxSize = process.env.MAX_FILE_SIZE || '10485760';
  const maxSizeInMB = parseInt(currentMaxSize) / (1024 * 1024);
  
  console.log(`📏 Current MAX_FILE_SIZE: ${currentMaxSize} bytes (${maxSizeInMB.toFixed(1)} MB)`);
  
  // Check if .env file exists and read it
  const envPath = path.join(__dirname, '.env');
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    const maxFileSizeMatch = envContent.match(/MAX_FILE_SIZE=(\d+)/);
    
    if (maxFileSizeMatch) {
      const envMaxSize = parseInt(maxFileSizeMatch[1]);
      const envMaxSizeInMB = envMaxSize / (1024 * 1024);
      console.log(`📄 .env file MAX_FILE_SIZE: ${envMaxSize} bytes (${envMaxSizeInMB.toFixed(1)} MB)`);
    } else {
      console.log('⚠️ MAX_FILE_SIZE not found in .env file');
    }
  } else {
    console.log('⚠️ .env file not found');
  }
  
  // Check test images in uploads directory
  const uploadsPath = path.join(__dirname, 'uploads', 'clothing');
  if (fs.existsSync(uploadsPath)) {
    const files = fs.readdirSync(uploadsPath).filter(file => 
      file.endsWith('.jpg') || file.endsWith('.png') || file.endsWith('.jpeg')
    );
    
    console.log(`\n📸 Found ${files.length} test images:`);
    files.forEach(file => {
      const filePath = path.join(uploadsPath, file);
      const stats = fs.statSync(filePath);
      const sizeInMB = stats.size / (1024 * 1024);
      console.log(`  - ${file}: ${stats.size} bytes (${sizeInMB.toFixed(2)} MB)`);
      
      if (stats.size > parseInt(currentMaxSize)) {
        console.log(`    ⚠️ This file exceeds the current limit!`);
      }
    });
  }
  
  console.log('\n💡 To increase the file size limit:');
  console.log('1. Update your .env file: MAX_FILE_SIZE=52428800 (50MB)');
  console.log('2. Restart your backend server');
  console.log('3. The limit will be applied to all file uploads');
}

checkFileSizeLimit(); 