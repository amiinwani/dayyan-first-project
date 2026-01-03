const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

// Helper to get auth token
const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    'Authorization': token ? `Bearer ${token}` : ''
  };
};

export interface ChatMessage {
  id?: string;
  content: string;
  sender: 'user' | 'ai';
  timestamp: string;
}

export interface Chat {
  id: string;
  title: string;
  lastMessage: string;
  timestamp: string;
  messageCount?: number;
  messages?: ChatMessage[];
}

// Stream chunk types
export type StreamChunk = 
  | { type: 'chat_id'; chatId: string }
  | { type: 'content'; content: string }
  | { type: 'done' }
  | { type: 'error'; error?: string };

// Chat API functions
export const chatAPI = {
  // Get all chats for the current user
  async getChats(): Promise<Chat[]> {
    const response = await fetch(`${API_URL}/chat/chats`, {
      headers: getAuthHeaders(),
      credentials: 'include'
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch chats');
    }
    
    return response.json();
  },

  // Get a specific chat
  async getChat(chatId: string): Promise<Chat> {
    const response = await fetch(`${API_URL}/chat/chats/${chatId}`, {
      headers: getAuthHeaders(),
      credentials: 'include'
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch chat');
    }
    
    return response.json();
  },

  // Create a new chat
  async createChat(title?: string): Promise<Chat> {
    const response = await fetch(`${API_URL}/chat/chats`, {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify({ title })
    });
    
    if (!response.ok) {
      throw new Error('Failed to create chat');
    }
    
    return response.json();
  },

  // Delete a chat
  async deleteChat(chatId: string): Promise<void> {
    const response = await fetch(`${API_URL}/chat/chats/${chatId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
      credentials: 'include'
    });
    
    if (!response.ok) {
      throw new Error('Failed to delete chat');
    }
  },

  // Send a message with streaming support
  async sendMessage(
    chatId: string, 
    content: string, 
    onChunk: (chunk: StreamChunk) => void,
    onError?: (error: string) => void
  ): Promise<void> {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/chat/chats/${chatId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        credentials: 'include',
        body: JSON.stringify({ content })
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      // Handle streaming response
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error('No response body');
      }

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
                onChunk(parsed);
              } catch (e) {
                console.error('Error parsing SSE data:', e);
              }
            }
          }
        }
      }
    } catch (error) {
      console.error('Error sending message:', error);
      if (onError) {
        onError(error instanceof Error ? error.message : 'Failed to send message');
      }
    }
  },

  // Update chat title
  async updateChatTitle(chatId: string, title: string): Promise<Chat> {
    const response = await fetch(`${API_URL}/chat/chats/${chatId}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify({ title })
    });
    
    if (!response.ok) {
      throw new Error('Failed to update chat');
    }
    
    return response.json();
  }
};

