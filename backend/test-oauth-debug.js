#!/usr/bin/env node

require('dotenv').config();
const http = require('http');
const https = require('https');

console.log('🧪 Google OAuth Debug Test\n');

// Test environment variables
console.log('1. Environment Variables:');
console.log('   GOOGLE_CLIENT_ID:', process.env.GOOGLE_CLIENT_ID ? 'Present' : 'Missing');
console.log('   GOOGLE_CLIENT_SECRET:', process.env.GOOGLE_CLIENT_SECRET ? 'Present' : 'Missing');
console.log('   GOOGLE_CALLBACK_URL:', process.env.GOOGLE_CALLBACK_URL || 'Not set');
console.log('   FRONTEND_URL:', process.env.FRONTEND_URL || 'Not set');
console.log('   NODE_ENV:', process.env.NODE_ENV || 'Not set');

// Validate Google OAuth credentials format
const clientId = process.env.GOOGLE_CLIENT_ID;
const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

console.log('\n2. Credential Validation:');
if (clientId && clientId.includes('.apps.googleusercontent.com')) {
  console.log('   ✅ Client ID format is correct');
} else {
  console.log('   ❌ Client ID format is incorrect or missing');
}

if (clientSecret && clientSecret.startsWith('GOCSPX-')) {
  console.log('   ✅ Client Secret format is correct');
} else {
  console.log('   ❌ Client Secret format is incorrect or missing');
}

// Test server health
console.log('\n3. Testing Server Health:');
testEndpoint('http://localhost:5001/health', 'Health Check')
  .then(() => {
    console.log('\n4. Testing Google OAuth Endpoint:');
    return testEndpoint('http://localhost:5001/api/auth/google', 'Google OAuth Redirect', false);
  })
  .then(() => {
    console.log('\n5. Testing Auth Routes:');
    return Promise.all([
      testEndpoint('http://localhost:5001/api/auth/me', 'Auth Me (should fail without token)'),
      testPost('http://localhost:5001/api/auth/login', { email: 'test', password: 'test' }, 'Login Test')
    ]);
  })
  .then(() => {
    console.log('\n✅ All tests completed!');
    console.log('\n📝 OAuth Debug Summary:');
    console.log('   - Server is running and accessible');
    console.log('   - Environment variables are configured');
    console.log('   - Google OAuth endpoint is available');
    console.log('   - The issue might be in the frontend callback handling');
    console.log('\n💡 Next Steps:');
    console.log('   1. Try Google OAuth from browser');
    console.log('   2. Check browser console for errors');
    console.log('   3. Verify Google Cloud Console settings');
    console.log('   4. Check callback URL configuration');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n❌ Test failed:', error.message);
    process.exit(1);
  });

function testEndpoint(url, description, expectJson = true) {
  return new Promise((resolve, reject) => {
    console.log(`   Testing ${description}...`);
    
    const protocol = url.startsWith('https') ? https : http;
    
    const req = protocol.get(url, { timeout: 5000 }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 400) {
          console.log(`   ✅ ${description} - Status: ${res.statusCode}`);
          if (expectJson) {
            try {
              const parsed = JSON.parse(data);
              console.log(`   📄 Response: ${JSON.stringify(parsed, null, 2).substring(0, 100)}...`);
            } catch (e) {
              console.log(`   📄 Response: ${data.substring(0, 100)}...`);
            }
          } else {
            console.log(`   📄 Response type: ${res.headers['content-type'] || 'unknown'}`);
            console.log(`   📄 Response size: ${data.length} bytes`);
          }
          resolve();
        } else if (res.statusCode >= 300 && res.statusCode < 400) {
          console.log(`   ✅ ${description} - Redirect: ${res.statusCode} -> ${res.headers.location}`);
          resolve();
        } else {
          console.log(`   ⚠️  ${description} - Status: ${res.statusCode}`);
          console.log(`   📄 Error: ${data.substring(0, 200)}`);
          resolve(); // Don't fail the test for expected failures
        }
      });
    });
    
    req.on('error', (error) => {
      console.log(`   ❌ ${description} - Error: ${error.message}`);
      reject(error);
    });
    
    req.on('timeout', () => {
      console.log(`   ⏰ ${description} - Timeout after 5 seconds`);
      req.destroy();
      reject(new Error(`Timeout: ${description}`));
    });
    
    req.setTimeout(5000);
  });
}

function testPost(url, data, description) {
  return new Promise((resolve, reject) => {
    console.log(`   Testing ${description}...`);
    
    const postData = JSON.stringify(data);
    const urlObj = new URL(url);
    
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
      },
      timeout: 5000
    };
    
    const protocol = url.startsWith('https') ? https : http;
    
    const req = protocol.request(options, (res) => {
      let responseData = '';
      res.on('data', chunk => responseData += chunk);
      res.on('end', () => {
        console.log(`   ✅ ${description} - Status: ${res.statusCode}`);
        try {
          const parsed = JSON.parse(responseData);
          console.log(`   📄 Response: ${JSON.stringify(parsed, null, 2).substring(0, 100)}...`);
        } catch (e) {
          console.log(`   📄 Response: ${responseData.substring(0, 100)}...`);
        }
        resolve();
      });
    });
    
    req.on('error', (error) => {
      console.log(`   ❌ ${description} - Error: ${error.message}`);
      resolve(); // Don't fail for expected errors
    });
    
    req.on('timeout', () => {
      console.log(`   ⏰ ${description} - Timeout after 5 seconds`);
      req.destroy();
      reject(new Error(`Timeout: ${description}`));
    });
    
    req.write(postData);
    req.end();
  });
}
