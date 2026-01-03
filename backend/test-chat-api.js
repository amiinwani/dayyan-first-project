const fetch = require('node-fetch');

// Test credentials - you should replace with actual auth token
const API_URL = 'http://localhost:5001/api';
const TEST_TOKEN = 'test-token'; // Replace with actual JWT token from login

async function testChatAPI() {
  console.log('Testing Chat API...\n');
  
  try {
    // Test 1: Create a new chat
    console.log('1. Creating new chat...');
    const createResponse = await fetch(`${API_URL}/chat/chats`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${TEST_TOKEN}`
      },
      body: JSON.stringify({ title: 'Test Chat' })
    });
    
    if (!createResponse.ok) {
      const error = await createResponse.text();
      console.log('Create chat failed:', createResponse.status, error);
      console.log('\n⚠️  Note: You need a valid JWT token from logging in');
      console.log('   1. Login via the frontend at http://localhost:3000');
      console.log('   2. Check localStorage for the token');
      console.log('   3. Replace TEST_TOKEN in this script');
      return;
    }
    
    const chat = await createResponse.json();
    console.log('✅ Chat created:', chat.id);
    
    // Test 2: Send a message
    console.log('\n2. Sending message to chat...');
    const messageResponse = await fetch(`${API_URL}/chat/chats/${chat.id}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${TEST_TOKEN}`
      },
      body: JSON.stringify({ 
        content: 'Hello! Can you explain what GraveAI is?' 
      })
    });
    
    if (!messageResponse.ok) {
      console.log('Send message failed:', messageResponse.status);
      return;
    }
    
    // Handle streaming response
    const reader = messageResponse.body.getReader();
    const decoder = new TextDecoder();
    let aiResponse = '';
    
    console.log('📝 Streaming AI response:');
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      
      const chunk = decoder.decode(value);
      const lines = chunk.split('\n');
      
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data.trim()) {
            try {
              const parsed = JSON.parse(data);
              if (parsed.type === 'content') {
                process.stdout.write(parsed.content);
                aiResponse += parsed.content;
              } else if (parsed.type === 'done') {
                console.log('\n\n✅ Response complete!');
              }
            } catch (e) {
              // Ignore parse errors
            }
          }
        }
      }
    }
    
    // Test 3: Get all chats
    console.log('\n3. Fetching all chats...');
    const chatsResponse = await fetch(`${API_URL}/chat/chats`, {
      headers: {
        'Authorization': `Bearer ${TEST_TOKEN}`
      }
    });
    
    if (chatsResponse.ok) {
      const chats = await chatsResponse.json();
      console.log(`✅ Found ${chats.length} chat(s)`);
      chats.forEach(c => {
        console.log(`   - ${c.title} (${c.messageCount} messages)`);
      });
    }
    
    console.log('\n🎉 All tests completed!');
    
  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

// Check if running directly
if (require.main === module) {
  console.log('⚠️  IMPORTANT: This test requires a valid JWT token');
  console.log('   1. Login via the frontend at http://localhost:3000');
  console.log('   2. Open browser DevTools and run: localStorage.getItem("token")');
  console.log('   3. Replace TEST_TOKEN in this script with the actual token\n');
  
  testChatAPI();
}

module.exports = testChatAPI;

