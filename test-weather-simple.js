// Simple weather API test using built-in Node.js modules
const https = require('https');
const fs = require('fs');
const path = require('path');

// Read environment variables from backend/.env
function loadEnvFile() {
  const envPath = path.join(__dirname, 'backend', '.env');
  
  if (!fs.existsSync(envPath)) {
    console.error('❌ backend/.env file not found');
    console.log('Please create backend/.env file with your WeatherAPI.com key');
    process.exit(1);
  }

  const envContent = fs.readFileSync(envPath, 'utf8');
  const envVars = {};
  
  envContent.split('\n').forEach(line => {
    const [key, value] = line.split('=');
    if (key && value) {
      envVars[key.trim()] = value.trim();
    }
  });
  
  return envVars;
}

function makeRequest(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (error) {
          reject(new Error('Invalid JSON response'));
        }
      });
    }).on('error', (error) => {
      reject(error);
    });
  });
}

async function testWeatherAPI() {
  console.log('🌤️  Testing WeatherAPI.com Integration...\n');

  const env = loadEnvFile();
  const API_KEY = env.WEATHERAPI_KEY;

  if (!API_KEY) {
    console.error('❌ WEATHERAPI_KEY not found in backend/.env file');
    console.log('Please add your WeatherAPI.com key to backend/.env:');
    console.log('WEATHERAPI_KEY=your_actual_api_key_here\n');
    process.exit(1);
  }

  console.log('✅ API Key found');
  console.log(`🔑 Key: ${API_KEY.substring(0, 8)}...${API_KEY.substring(API_KEY.length - 4)}\n`);

  try {
    // Test weather by coordinates (New York)
    console.log('📍 Testing weather by coordinates (New York)...');
    const url = `https://api.weatherapi.com/v1/current.json?key=${API_KEY}&q=40.7128,-74.0060&aqi=yes`;
    
    const data = await makeRequest(url);
    
    if (data.error) {
      throw new Error(data.error.message);
    }

    console.log(`   ✅ Location: ${data.location.name}, ${data.location.country}`);
    console.log(`   🌡️  Temperature: ${data.current.temp_c}°C (feels like ${data.current.feelslike_c}°C)`);
    console.log(`   ☁️  Condition: ${data.current.condition.text}`);
    console.log(`   💧 Humidity: ${data.current.humidity}%`);
    console.log(`   💨 Wind: ${data.current.wind_kph} km/h`);
    console.log(`   ☀️  UV Index: ${data.current.uv}`);
    
    console.log('\n🎉 Weather API test successful!');
    console.log('\n📊 Your API Status:');
    console.log('   • WeatherAPI.com integration: ✅ Working');
    console.log('   • Free tier: 1,000,000 calls/month');
    console.log('   • Perfect for OutfitMind development!');
    
    console.log('\n🚀 Next Steps:');
    console.log('   1. Start your backend server: cd backend && npm start');
    console.log('   2. Start your frontend: cd frontend && npm start');
    console.log('   3. Visit your app and allow location access');
    console.log('   4. See real weather data in the Suggestions page!');
    
  } catch (error) {
    console.error('❌ Weather API test failed:');
    console.error(`   Error: ${error.message}`);
    
    console.log('\n🔧 Troubleshooting:');
    console.log('   1. Check if your API key is correct');
    console.log('   2. Make sure your WeatherAPI.com account is active');
    console.log('   3. Check your internet connection');
    process.exit(1);
  }
}

testWeatherAPI(); 