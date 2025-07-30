import React, { useState, useEffect, useRef } from 'react';
import { api } from '../lib/api';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { ScrollArea } from './ui/scroll-area';
import { Badge } from './ui/badge';
import { Loader2, Send, Sparkles, MessageSquare, TrendingUp } from 'lucide-react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface StylistSession {
  id: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
}

export const AIStylistChat: React.FC = () => {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [sessions, setSessions] = useState<StylistSession[]>([]);
  const [showSessions, setShowSessions] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      const response = await api.getStylistSessions();
      if (response.success && response.data) {
        setSessions(response.data);
      }
    } catch (error) {
      console.error('Failed to load sessions:', error);
    }
  };

  const sendMessage = async () => {
    if (!message.trim() || isLoading) return;

    const userMessage: Message = {
      role: 'user',
      content: message,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setMessage('');
    setIsLoading(true);

    try {
      const response = await api.sendStylistMessage(message, sessionId || undefined);
      
      if (response.success) {
        setSessionId(response.sessionId);
        
        const aiMessage: Message = {
          role: 'assistant',
          content: response.response.message,
          timestamp: new Date()
        };

        setMessages(prev => [...prev, aiMessage]);
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      const errorMessage: Message = {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const startNewSession = () => {
    setSessionId(null);
    setMessages([]);
    setShowSessions(false);
  };

  const loadSession = async (sessionId: string) => {
    try {
      const response = await api.getStylistSession(sessionId);
      if (response.success && response.session) {
        setSessionId(sessionId);
        setMessages(response.session.messages || []);
        setShowSessions(false);
      }
    } catch (error) {
      console.error('Failed to load session:', error);
    }
  };

  const deleteSession = async (sessionId: string) => {
    try {
      await api.deleteStylistSession(sessionId);
      await loadSessions();
      if (sessionId === sessionId) {
        startNewSession();
      }
    } catch (error) {
      console.error('Failed to delete session:', error);
    }
  };

  const generateOutfitSuggestions = async () => {
    setIsLoading(true);
    try {
      const response = await api.generateOutfitSuggestions();
      if (response.success) {
        const suggestionMessage: Message = {
          role: 'assistant',
          content: response.suggestions.message,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, suggestionMessage]);
      }
    } catch (error) {
      console.error('Failed to generate suggestions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4">
      <Card className="h-[600px] flex flex-col">
        <CardHeader className="border-b">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Sparkles className="h-5 w-5 text-purple-500" />
              <CardTitle>AI Stylist Chat</CardTitle>
            </div>
            <div className="flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowSessions(!showSessions)}
              >
                <MessageSquare className="h-4 w-4 mr-2" />
                Sessions
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={startNewSession}
              >
                New Chat
              </Button>
            </div>
          </div>
        </CardHeader>

        <div className="flex-1 flex">
          {/* Sessions Sidebar */}
          {showSessions && (
            <div className="w-64 border-r p-4">
              <h3 className="font-semibold mb-4">Previous Sessions</h3>
              <ScrollArea className="h-full">
                {sessions.map((session) => (
                  <div
                    key={session.id}
                    className="p-3 border rounded-lg mb-2 cursor-pointer hover:bg-gray-50"
                    onClick={() => loadSession(session.id)}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <p className="text-sm font-medium truncate">
                          {session.messages[0]?.content.slice(0, 30)}...
                        </p>
                        <p className="text-xs text-gray-500">
                          {new Date(session.updatedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteSession(session.id);
                        }}
                      >
                        ×
                      </Button>
                    </div>
                  </div>
                ))}
              </ScrollArea>
            </div>
          )}

          {/* Chat Area */}
          <div className="flex-1 flex flex-col">
            <ScrollArea className="flex-1 p-4">
              {messages.length === 0 && (
                <div className="text-center text-gray-500 mt-8">
                  <Sparkles className="h-12 w-12 mx-auto mb-4 text-purple-300" />
                  <h3 className="text-lg font-semibold mb-2">Welcome to your AI Stylist!</h3>
                  <p className="mb-4">Ask me anything about fashion, styling, or your wardrobe.</p>
                  <div className="space-y-2">
                    <Button
                      variant="outline"
                      onClick={() => setMessage("What should I wear for a job interview?")}
                    >
                      Job interview outfit
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setMessage("How can I style my basic white t-shirt?")}
                    >
                      Style basics
                    </Button>
                    <Button
                      variant="outline"
                      onClick={generateOutfitSuggestions}
                    >
                      <TrendingUp className="h-4 w-4 mr-2" />
                      Get outfit suggestions
                    </Button>
                  </div>
                </div>
              )}

              {messages.map((msg, index) => (
                <div
                  key={index}
                  className={`mb-4 flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[70%] p-3 rounded-lg ${
                      msg.role === 'user'
                        ? 'bg-purple-500 text-white'
                        : 'bg-gray-100 text-gray-900'
                    }`}
                  >
                    <p className="text-sm">{msg.content}</p>
                    <p className="text-xs opacity-70 mt-1">
                      {msg.timestamp.toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ))}

              {isLoading && (
                <div className="flex justify-start mb-4">
                  <div className="bg-gray-100 p-3 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span className="text-sm">AI Stylist is thinking...</span>
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </ScrollArea>

            {/* Input Area */}
            <div className="border-t p-4">
              <div className="flex space-x-2">
                <Input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Ask your AI stylist anything..."
                  disabled={isLoading}
                  className="flex-1"
                />
                <Button
                  onClick={sendMessage}
                  disabled={!message.trim() || isLoading}
                  size="sm"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}; 