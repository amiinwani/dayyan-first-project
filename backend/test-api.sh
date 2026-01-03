#!/bin/bash

API_URL="http://localhost:5001/api"
EMAIL="test_$(date +%s)@example.com"
PASSWORD="TestPass123!"

echo "🧪 Testing Authentication Flow..."
echo ""

# Test signup
echo "1. Testing signup..."
SIGNUP_RESPONSE=$(curl -s -X POST "$API_URL/auth/signup" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Test User\",\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")

echo "Response: $SIGNUP_RESPONSE"

# Extract token using grep and sed
TOKEN=$(echo "$SIGNUP_RESPONSE" | grep -o '"token":"[^"]*' | sed 's/"token":"//')

if [ -z "$TOKEN" ]; then
  echo "❌ Failed to get token"
  exit 1
fi

echo "✅ Got token: ${TOKEN:0:20}..."
echo ""

# Test /me endpoint
echo "2. Testing /me endpoint..."
ME_RESPONSE=$(curl -s -X GET "$API_URL/auth/me" \
  -H "Authorization: Bearer $TOKEN")
echo "Response: $ME_RESPONSE"
echo ""

# Create a chat
echo "3. Testing chat creation..."
CHAT_RESPONSE=$(curl -s -X POST "$API_URL/chat/chats" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"title":"Test Chat"}')
echo "Response: $CHAT_RESPONSE"

# Extract chat ID
CHAT_ID=$(echo "$CHAT_RESPONSE" | grep -o '"_id":"[^"]*' | sed 's/"_id":"//')

if [ -z "$CHAT_ID" ]; then
  echo "❌ Failed to create chat"
  exit 1
fi

echo "✅ Chat created with ID: $CHAT_ID"
echo ""

# Test message sending
echo "4. Testing message sending..."
curl -X POST "$API_URL/chat/chats/$CHAT_ID/messages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"content":"Hello, test message!"}' \
  --no-buffer 2>/dev/null | head -5

echo ""
echo ""

# Get all chats
echo "5. Testing get all chats..."
CHATS_RESPONSE=$(curl -s -X GET "$API_URL/chat/chats" \
  -H "Authorization: Bearer $TOKEN")
echo "Response: $CHATS_RESPONSE"
echo ""

echo "✅ All tests completed!"
echo ""
echo "🔑 Token for browser testing:"
echo "$TOKEN"
echo ""
echo "💡 Copy and paste in browser console:"
echo "localStorage.setItem('token', '$TOKEN')"

