const express = require('express');
const router = express.Router();
const OpenAI = require('openai');
const Chat = require('../models/Chat');
const authenticate = require('../middleware/auth');

// Initialize OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Get all chats for a user
router.get('/chats', authenticate, async (req, res) => {
  try {
    const chats = await Chat.find({ 
      userId: req.user._id || req.user.userId,
      isActive: true 
    })
    .sort({ updatedAt: -1 })
    .select('title createdAt updatedAt messages')
    .lean();
    
    // Format chats with last message info
    const formattedChats = chats.map(chat => ({
      id: chat._id,
      title: chat.title,
      lastMessage: chat.messages.length > 0 
        ? chat.messages[chat.messages.length - 1].content.substring(0, 50) + '...'
        : 'No messages yet',
      timestamp: chat.updatedAt,
      messageCount: chat.messages.length
    }));
    
    res.json(formattedChats);
  } catch (error) {
    console.error('Error fetching chats:', error);
    res.status(500).json({ error: 'Failed to fetch chats' });
  }
});

// Get a specific chat
router.get('/chats/:chatId', authenticate, async (req, res) => {
  try {
    const chat = await Chat.findOne({
      _id: req.params.chatId,
      userId: req.user.userId
    });
    
    if (!chat) {
      return res.status(404).json({ error: 'Chat not found' });
    }
    
    res.json(chat);
  } catch (error) {
    console.error('Error fetching chat:', error);
    res.status(500).json({ error: 'Failed to fetch chat' });
  }
});

// Create a new chat
router.post('/chats', authenticate, async (req, res) => {
  try {
    const newChat = new Chat({
      userId: req.user._id || req.user.userId,
      title: req.body.title || 'New Chat',
      messages: []
    });
    
    await newChat.save();
    res.json(newChat);
  } catch (error) {
    console.error('Error creating chat:', error);
    res.status(500).json({ error: 'Failed to create chat' });
  }
});

// Delete a chat
router.delete('/chats/:chatId', authenticate, async (req, res) => {
  try {
    const chat = await Chat.findOne({
      _id: req.params.chatId,
      userId: req.user.userId
    });
    
    if (!chat) {
      return res.status(404).json({ error: 'Chat not found' });
    }
    
    // Soft delete by marking as inactive
    chat.isActive = false;
    await chat.save();
    
    res.json({ message: 'Chat deleted successfully' });
  } catch (error) {
    console.error('Error deleting chat:', error);
    res.status(500).json({ error: 'Failed to delete chat' });
  }
});

// Send a message (with streaming support)
router.post('/chats/:chatId/messages', authenticate, async (req, res) => {
  try {
    const { content } = req.body;
    
    if (!content) {
      return res.status(400).json({ error: 'Message content is required' });
    }
    
    // Find or create chat
    let chat;
    if (req.params.chatId === 'new') {
      chat = new Chat({
        userId: req.user._id || req.user.userId,
        messages: []
      });
    } else {
      chat = await Chat.findOne({
        _id: req.params.chatId,
        userId: req.user.userId
      });
      
      if (!chat) {
        return res.status(404).json({ error: 'Chat not found' });
      }
    }
    
    // Add user message
    chat.messages.push({
      content,
      sender: 'user',
      timestamp: new Date()
    });
    
    // Set up SSE for streaming
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': process.env.FRONTEND_URL || 'http://localhost:3000',
      'Access-Control-Allow-Credentials': 'true'
    });
    
    // Send chat ID immediately
    res.write(`data: ${JSON.stringify({ type: 'chat_id', chatId: chat._id.toString() })}\n\n`);
    
    try {
      // Get the last 10 messages for context
      const context = chat.messages.slice(-10).map(msg => ({
        role: msg.sender === 'user' ? 'user' : 'assistant',
        content: msg.content
      }));
      
      // Create OpenAI stream
      const stream = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are GraveAI, a helpful and intelligent assistant. Provide clear, concise, and helpful responses.'
          },
          ...context
        ],
        stream: true,
        temperature: 0.7,
        max_tokens: 1000
      });
      
      let fullResponse = '';
      
      // Stream the response
      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || '';
        if (content) {
          fullResponse += content;
          res.write(`data: ${JSON.stringify({ type: 'content', content })}\n\n`);
        }
      }
      
      // Save AI response to chat
      chat.messages.push({
        content: fullResponse,
        sender: 'ai',
        timestamp: new Date()
      });
      
      await chat.save();
      
      // Send completion signal
      res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
      res.end();
      
    } catch (openAIError) {
      console.error('OpenAI API error:', openAIError);
      
      // Send error message
      res.write(`data: ${JSON.stringify({ 
        type: 'error', 
        error: 'Failed to get AI response. Please try again.' 
      })}\n\n`);
      res.end();
      
      // Still save the user message
      await chat.save();
    }
    
  } catch (error) {
    console.error('Error processing message:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to process message' });
    } else {
      res.write(`data: ${JSON.stringify({ type: 'error', error: 'Server error' })}\n\n`);
      res.end();
    }
  }
});

// Update chat title
router.patch('/chats/:chatId', authenticate, async (req, res) => {
  try {
    const { title } = req.body;
    
    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }
    
    const chat = await Chat.findOne({
      _id: req.params.chatId,
      userId: req.user.userId
    });
    
    if (!chat) {
      return res.status(404).json({ error: 'Chat not found' });
    }
    
    chat.title = title;
    await chat.save();
    
    res.json(chat);
  } catch (error) {
    console.error('Error updating chat:', error);
    res.status(500).json({ error: 'Failed to update chat' });
  }
});

module.exports = router;
