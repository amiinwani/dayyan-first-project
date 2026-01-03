'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar } from '@/components/ui/avatar';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MessageSquare, LogOut, Loader2, Send, Bot, User, Plus, Menu, Clock, Settings, Mail, CheckCircle, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { chatAPI, type Chat as ChatType, type ChatMessage } from '@/lib/api';



export default function ChatPage() {
  const { user, loading, logout, isAuthenticated } = useAuth();
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [previousChats, setPreviousChats] = useState<ChatType[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [loadingChats, setLoadingChats] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageIdCounter = useRef(0);

  // Set mounted state for hydration
  useEffect(() => {
    setMounted(true);
  }, []);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/autentication/login');
    }
  }, [loading, isAuthenticated, router]);

  // Load previous chats
  useEffect(() => {
    if (isAuthenticated && mounted) {
      loadChats();
    }
  }, [isAuthenticated, mounted]);

  const loadChats = async () => {
    setLoadingChats(true);
    try {
      const chats = await chatAPI.getChats();
      setPreviousChats(chats);
    } catch (error) {
      console.error('Failed to load chats:', error);
      toast.error('Failed to load previous chats');
    } finally {
      setLoadingChats(false);
    }
  };

  const loadChat = async (chatId: string) => {
    try {
      const chat = await chatAPI.getChat(chatId);
      setCurrentChatId(chatId);
      setMessages(chat.messages || []);
      setSidebarOpen(false);
      toast.success('Chat loaded');
    } catch (error) {
      console.error('Failed to load chat:', error);
      toast.error('Failed to load chat');
    }
  };

  const createNewChat = async () => {
    try {
      // Clear current chat
      setCurrentChatId(null);
      setMessages([]);
      setStreamingContent('');
      
      toast.success('Started new chat');
      setSidebarOpen(false);
    } catch (error) {
      console.error('Failed to create new chat:', error);
      toast.error('Failed to create new chat');
    }
  };

  const deleteChat = async (chatId: string) => {
    try {
      await chatAPI.deleteChat(chatId);
      if (currentChatId === chatId) {
        setCurrentChatId(null);
        setMessages([]);
      }
      await loadChats();
      toast.success('Chat deleted');
    } catch (error) {
      console.error('Failed to delete chat:', error);
      toast.error('Failed to delete chat');
    }
  };

  // Auto-scroll to bottom when new messages are added
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const generateMessageId = () => {
    messageIdCounter.current += 1;
    return `msg-${messageIdCounter.current}-${Math.random().toString(36).substr(2, 9)}`;
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim() || inputValue.length > 2000) return;

    const userMessage: ChatMessage = {
      id: generateMessageId(),
      content: inputValue.trim(),
      sender: 'user',
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsTyping(true);
    setStreamingContent('');

    try {
      const chatId = currentChatId || 'new';
      let aiResponseContent = '';

      await chatAPI.sendMessage(
        chatId,
        userMessage.content,
        (chunk) => {
          if (chunk.type === 'chat_id' && !currentChatId) {
            setCurrentChatId(chunk.chatId);
          } else if (chunk.type === 'content') {
            aiResponseContent += chunk.content;
            setStreamingContent(prev => prev + chunk.content);
          } else if (chunk.type === 'done') {
            const aiMessage: ChatMessage = {
              id: generateMessageId(),
              content: aiResponseContent,
        sender: 'ai',
              timestamp: new Date().toISOString(),
            };
            setMessages(prev => [...prev, aiMessage]);
            setStreamingContent('');
            setIsTyping(false);
            // Reload chats to update the list
            loadChats();
          } else if (chunk.type === 'error') {
            toast.error(chunk.error || 'Failed to get AI response');
            setIsTyping(false);
            setStreamingContent('');
          }
        },
        (error) => {
          console.error('Error:', error);
          toast.error('Failed to send message');
          setIsTyping(false);
          setStreamingContent('');
        }
      );
    } catch (error) {
      console.error('Failed to send message:', error);
      toast.error('Failed to send message');
      setIsTyping(false);
      setStreamingContent('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Logged out successfully');
      router.push('/');
    } catch {
      toast.error('Logout failed');
    }
  };

  // Show loading screen while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Show nothing while redirecting
  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="h-screen bg-gradient-to-br from-background via-background to-muted/20 flex overflow-hidden">
      {/* Sidebar */}
      <aside className={`hidden lg:flex bg-card border-r border-border/50 flex-col transition-all duration-300 ${
        desktopSidebarOpen ? 'w-80' : 'w-16'
      }`}>
        {/* Sidebar Header */}
        <div className={`border-b border-border/50 ${desktopSidebarOpen ? 'p-6' : 'p-3'}`}>
          {desktopSidebarOpen ? (
            <Button 
              className="w-full bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary shadow-lg hover:shadow-xl transition-all duration-200"
              size="lg"
              onClick={createNewChat}
            >
              <Plus className="w-5 h-5 mr-2" />
              New Chat
            </Button>
          ) : (
            <Button 
              className="w-full bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary"
              size="icon"
              onClick={createNewChat}
              title="New Chat"
            >
              <Plus className="w-5 h-5" />
            </Button>
          )}
        </div>
        
        {/* Toggle Sidebar Button */}
        <div className="p-3 border-b border-border/50">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDesktopSidebarOpen(!desktopSidebarOpen)}
            className="w-full"
            title={desktopSidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
          >
            {desktopSidebarOpen ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
          </Button>
        </div>

        {/* Previous Chats */}
        <div className="flex-1 overflow-y-auto">
          {desktopSidebarOpen ? (
            <div className="p-4">
              <h3 className="text-sm font-semibold text-muted-foreground mb-3">Previous Chats</h3>
              {loadingChats ? (
                <div className="flex justify-center py-4">
                  <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <div className="space-y-2">
                  {previousChats.length === 0 ? (
                    <p className="text-xs text-muted-foreground text-center py-4">No previous chats</p>
                  ) : (
                    previousChats.map((chat) => (
                      <div
                        key={chat.id}
                        className={`p-3 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors duration-200 group ${
                          currentChatId === chat.id ? 'bg-muted/50' : ''
                        }`}
                        onClick={() => loadChat(chat.id)}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-sm truncate">{chat.title}</h4>
                            <p className="text-xs text-muted-foreground truncate mt-1">{chat.lastMessage}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <span className="text-xs text-muted-foreground flex items-center">
                              <Clock className="w-3 h-3 mr-1" />
                              {mounted && new Date(chat.timestamp).toLocaleDateString()}
                            </span>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteChat(chat.id);
                              }}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="p-3 space-y-2">
              {previousChats.slice(0, 5).map((chat) => (
                <Button
                  key={chat.id}
                  variant="ghost"
                  size="icon"
                  className={`w-full ${currentChatId === chat.id ? 'bg-muted/50' : ''}`}
                  onClick={() => loadChat(chat.id)}
                  title={chat.title}
                >
                  <MessageSquare className="w-4 h-4" />
                </Button>
              ))}
            </div>
          )}
        </div>

        {/* Profile Section */}
        <div className="border-t border-border/50 p-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              {desktopSidebarOpen ? (
                <Button 
                  variant="ghost" 
                  className="w-full justify-start p-3 hover:bg-muted/50 transition-colors duration-200"
                >
                  <Avatar className="w-10 h-10 mr-3">
                    <div className="w-full h-full rounded-full bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center">
                      <User className="w-5 h-5 text-white" />
                    </div>
                  </Avatar>
                  <div className="flex-1 text-left">
                    <p className="font-medium text-sm">{user?.name || 'User'}</p>
                    <p className="text-xs text-muted-foreground">{user?.email || 'user@example.com'}</p>
                  </div>
                </Button>
              ) : (
                <Button 
                  variant="ghost" 
                  size="icon"
                  className="w-full p-2 hover:bg-muted/50 transition-colors duration-200"
                  title={`${user?.name || 'User'} - ${user?.email || 'user@example.com'}`}
                >
                  <Avatar className="w-8 h-8">
                    <div className="w-full h-full rounded-full bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center">
                      <User className="w-4 h-4 text-white" />
                    </div>
                  </Avatar>
                </Button>
              )}
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-72" align="end" alignOffset={-40}>
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <div className="p-3 space-y-3">
                <div className="flex items-center gap-3">
                  <Avatar className="w-16 h-16">
                    <div className="w-full h-full rounded-full bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center">
                      <User className="w-8 h-8 text-white" />
                    </div>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-semibold">{user?.name || 'User'}</p>
                    <p className="text-sm text-muted-foreground">{user?.email || 'user@example.com'}</p>
                  </div>
                </div>
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between py-1">
                    <span className="text-sm text-muted-foreground flex items-center">
                      <Mail className="w-4 h-4 mr-2" />
                      Email
                    </span>
                    <span className="text-sm">{user?.email}</span>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <span className="text-sm text-muted-foreground flex items-center">
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Status
                    </span>
                    <span className={`text-sm font-medium ${user?.isVerified ? 'text-green-600' : 'text-yellow-600'}`}>
                      {user?.isVerified ? 'Verified' : 'Unverified'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <span className="text-sm text-muted-foreground flex items-center">
                      <Clock className="w-4 h-4 mr-2" />
                      Member Since
                    </span>
                    <span className="text-sm">{user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}</span>
                  </div>
                </div>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="cursor-pointer" onClick={() => toast.info('Settings coming soon!')}>
                <Settings className="w-4 h-4 mr-2" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer text-red-600" onClick={handleLogout}>
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      {/* Mobile Sidebar */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="w-80 p-0">
          <SheetHeader className="p-6 border-b border-border/50">
            <SheetTitle>GraveAI</SheetTitle>
          </SheetHeader>
          
          {/* Mobile Sidebar Content */}
          <div className="flex flex-col h-full">
                        <div className="p-4">
              <Button 
                className="w-full bg-gradient-to-r from-primary to-primary/90"
                size="lg"
                onClick={() => {
                  createNewChat();
                  setSidebarOpen(false);
                }}
              >
                <Plus className="w-5 h-5 mr-2" />
                New Chat
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto px-4">
              <h3 className="text-sm font-semibold text-muted-foreground mb-3">Previous Chats</h3>
              {loadingChats ? (
                <div className="flex justify-center py-4">
                  <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <div className="space-y-2">
                  {previousChats.length === 0 ? (
                    <p className="text-xs text-muted-foreground text-center py-4">No previous chats</p>
                  ) : (
                    previousChats.map((chat) => (
                      <div
                        key={chat.id}
                        className={`p-3 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors ${
                          currentChatId === chat.id ? 'bg-muted/50' : ''
                        }`}
                        onClick={() => {
                          loadChat(chat.id);
                          setSidebarOpen(false);
                        }}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-sm truncate">{chat.title}</h4>
                            <p className="text-xs text-muted-foreground truncate mt-1">{chat.lastMessage}</p>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteChat(chat.id);
                            }}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                        <span className="text-xs text-muted-foreground flex items-center mt-2">
                          <Clock className="w-3 h-3 mr-1" />
                          {mounted && new Date(chat.timestamp).toLocaleDateString()}
              </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Mobile Profile Section */}
            <div className="border-t border-border/50 p-4">
              <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg mb-3">
                <Avatar className="w-10 h-10">
                  <div className="w-full h-full rounded-full bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center">
                    <User className="w-5 h-5 text-white" />
                  </div>
                </Avatar>
                <div className="flex-1">
                  <p className="font-medium text-sm">{user?.name || 'User'}</p>
                  <p className="text-xs text-muted-foreground">{user?.email || 'user@example.com'}</p>
                </div>
              </div>
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => {
                  handleLogout();
                  setSidebarOpen(false);
                }}
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

            {/* Main Chat Area */}
      <main className="flex-1 flex flex-col min-h-0">
        {/* Top Header */}
        <header className="border-b border-border/40 backdrop-blur-sm bg-background/80 h-16 flex items-center px-4 flex-shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden mr-2"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="w-5 h-5" />
          </Button>
          <div className="flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-primary" />
            <span className="text-lg font-bold">GraveAI</span>
          </div>
        </header>

        {/* Chat Container */}
        <div className="flex-1 flex flex-col min-h-0">
          {/* Chat Messages Area */}
          <div className="flex-1 p-4 min-h-0">
            <div className="h-full flex flex-col bg-background/60 backdrop-blur-xl border border-border/50 shadow-2xl rounded-xl">
              {/* Chat Header - Fixed */}
              <div className="flex-shrink-0 p-4 bg-gradient-to-r from-background to-muted/20 border-b border-border/30 rounded-t-xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-primary to-primary/80 rounded-2xl flex items-center justify-center">
                      <MessageSquare className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold">Chat with GraveAI</h2>
                      <p className="text-sm text-muted-foreground font-normal">Your intelligent AI assistant</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-xs text-muted-foreground">Online</span>
                  </div>
                </div>
              </div>
              
              {/* Messages Area - Scrollable */}
              <div className="flex-1 min-h-0 flex flex-col">
                <ScrollArea className="flex-1 px-6" ref={scrollAreaRef}>
                  {messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center py-20">
                      <div className="relative">
                        <div className="w-20 h-20 bg-gradient-to-br from-primary/20 to-primary/5 rounded-2xl flex items-center justify-center mb-6">
                          <Bot className="w-10 h-10 text-primary" />
                        </div>
                        <div className="absolute -top-1 -right-1 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                          <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                        </div>
                      </div>
                      <h3 className="text-3xl font-bold mb-3 bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
                        Welcome to GraveAI
                      </h3>
                      <p className="text-muted-foreground mb-8 max-w-md text-lg leading-relaxed">
                        Start a conversation with your AI assistant. Ask questions, get help, or just chat!
                      </p>
                      <div className="flex gap-2 text-xs text-muted-foreground">
                        <span className="px-3 py-1 bg-muted/50 rounded-full">💡 Ask anything</span>
                        <span className="px-3 py-1 bg-muted/50 rounded-full">🚀 Instant responses</span>
                        <span className="px-3 py-1 bg-muted/50 rounded-full">🎯 Smart assistance</span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6 py-6">
                {messages.map((message) => (
                  <div
                    key={message.id}
                          className={`flex items-start gap-4 ${
                            message.sender === 'user' ? 'flex-row-reverse' : 'flex-row'
                          }`}
                        >
                          {/* Avatar */}
                          <div className="flex-shrink-0 flex flex-col items-center">
                            <Avatar className={`w-10 h-10 ring-2 ring-offset-2 ${
                              message.sender === 'user' 
                                ? 'ring-primary/20 ring-offset-background' 
                                : 'ring-green-500/20 ring-offset-background'
                            }`}>
                              <div className={`w-full h-full rounded-full flex items-center justify-center ${
                                message.sender === 'user'
                                  ? 'bg-gradient-to-br from-primary to-primary/80'
                                  : 'bg-gradient-to-br from-green-500 to-emerald-600'
                              }`}>
                                {message.sender === 'user' ? (
                                  <User className="w-5 h-5 text-white" />
                                ) : (
                                  <Bot className="w-5 h-5 text-white" />
                                )}
                              </div>
                      </Avatar>
                          </div>
                          
                                                    {/* Message Content */}
                          <div className={`flex flex-col flex-1 min-w-0 ${
                            message.sender === 'user' ? 'items-end' : 'items-start'
                          }`}>
                            <div
                              className={`max-w-[75%] rounded-2xl px-4 py-3 shadow-sm ${
                                message.sender === 'user'
                                  ? 'bg-gradient-to-r from-primary to-primary/90 text-primary-foreground rounded-br-md'
                                  : 'bg-white dark:bg-slate-800 border border-border/50 rounded-bl-md'
                              }`}
                            >
                              <div className={`text-[15px] leading-[1.6] ${
                                message.sender === 'user' ? 'text-primary-foreground' : 'text-foreground'
                              }`}>
                                <pre className="whitespace-pre-wrap break-words font-inherit font-sans">
                                  {message.content}
                                </pre>
                              </div>
                            </div>
                            <span className={`text-xs text-muted-foreground mt-2 px-2 ${
                              message.sender === 'user' ? 'text-right' : 'text-left'
                            }`} suppressHydrationWarning>
                              {mounted && new Date(message.timestamp).toLocaleTimeString([], { 
                                hour: '2-digit', 
                                minute: '2-digit' 
                              })}
                            </span>
                          </div>
                  </div>
                ))}
                
                                                            {/* AI Streaming Response */}
                      {isTyping && (
                        <div className="flex items-start gap-4 flex-row">
                          <div className="flex-shrink-0 flex flex-col items-center">
                            <Avatar className="w-10 h-10 ring-2 ring-green-500/20 ring-offset-2 ring-offset-background">
                              <div className="w-full h-full rounded-full bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center">
                                <Bot className="w-5 h-5 text-white" />
                              </div>
                            </Avatar>
                          </div>
                          <div className="flex flex-col flex-1 min-w-0 items-start">
                            <div className="max-w-[75%] rounded-2xl px-4 py-3 shadow-sm bg-white dark:bg-slate-800 border border-border/50 rounded-bl-md">
                              {streamingContent ? (
                                <div className="text-[15px] leading-[1.6] text-foreground">
                                  <pre className="whitespace-pre-wrap break-words font-inherit font-sans">
                                    {streamingContent}
                                  </pre>
                                  <span className="inline-block w-2 h-5 bg-foreground/60 animate-pulse ml-0.5" />
                                </div>
                              ) : (
                                <div className="flex space-x-1.5 py-2">
                                  <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" />
                                  <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.15s' }} />
                                  <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.3s' }} />
                                </div>
                              )}
                            </div>
                            {streamingContent && (
                              <span className="text-xs text-muted-foreground mt-2 px-2">
                                GraveAI is typing...
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                <div ref={messagesEndRef} />
              </div>
                  )}
            </ScrollArea>
                              </div>
              
              {/* Message Input Area - Fixed at bottom */}
              <div className="flex-shrink-0 border-t bg-muted/30 p-6 rounded-b-xl">
                <div className="flex items-end gap-3">
                  <div className="flex-1 relative">
                    <Input
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder="Type your message here..."
                      maxLength={2000}
                      className="min-h-[52px] text-base rounded-2xl border-2 border-border/50 focus:border-primary/50 bg-background/80 backdrop-blur-sm px-6 py-3 pr-12 resize-none shadow-sm transition-all duration-200"
                      disabled={isTyping}
                    />
                    {inputValue.trim() && (
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-xs text-muted-foreground">
                        <kbd className="px-2 py-1 bg-muted rounded text-[10px]">↵ Enter</kbd>
                      </div>
                    )}
                  </div>
                  <Button 
                    onClick={handleSendMessage} 
                    disabled={!inputValue.trim() || isTyping}
                    size="lg"
                    className="h-[52px] w-[52px] rounded-2xl bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isTyping ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Send className="w-5 h-5" />
                    )}
                  </Button>
                </div>
                <div className="flex justify-center items-center mt-3 text-xs text-muted-foreground">
                  <span>✨ Powered by GraveAI</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
