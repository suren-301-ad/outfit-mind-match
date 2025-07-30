import React, { useState, useEffect, useRef } from 'react';
import { api } from '../lib/api';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { ScrollArea } from './ui/scroll-area';
import { Badge } from './ui/badge';
import { Loader2, Send, Sparkles, MessageSquare, TrendingUp, RotateCcw, User, Shirt, Lightbulb, Palette } from 'lucide-react';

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
  const [suggestionInput, setSuggestionInput] = useState('');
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

  const handleSuggestionSubmit = () => {
    if (suggestionInput.trim()) {
      setMessage(suggestionInput);
      setSuggestionInput('');
    }
  };

  const quickSuggestions = [
    "What should I wear for a job interview?",
    "How can I style my basic white t-shirt?",
    "What colors work best for my skin tone?",
    "How do I build a capsule wardrobe?",
    "What's trending this season?"
  ];

  return (
    <div className="max-w-6xl mx-auto p-4">
      <Card className="h-[700px] flex flex-col neomorphic-card">
        <CardHeader className="border-b border-border/50 bg-gradient-to-r from-surface to-surface-raised">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-full bg-gradient-to-br from-purple-100 to-purple-200">
                <Sparkles className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <CardTitle className="text-lg font-semibold text-foreground">Style Chat</CardTitle>
                <p className="text-sm text-muted-foreground">Ask me anything about fashion and style</p>
              </div>
            </div>
            <div className="flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowSessions(!showSessions)}
                className="neomorphic-button"
              >
                <MessageSquare className="h-4 w-4 mr-2" />
                Sessions
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={startNewSession}
                className="neomorphic-button"
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                Clear Chat
              </Button>
            </div>
          </div>
        </CardHeader>

        <div className="flex-1 flex">
          {/* Sessions Sidebar */}
          {showSessions && (
            <div className="w-64 border-r border-border/50 bg-surface-sunken">
              <div className="p-4 border-b border-border/50">
                <h3 className="font-semibold text-foreground">Previous Sessions</h3>
              </div>
              <ScrollArea className="h-full">
                <div className="p-4 space-y-2">
                  {sessions.map((session) => (
                    <div
                      key={session.id}
                      className="p-3 rounded-lg bg-surface hover:bg-surface-raised transition-colors cursor-pointer border border-border/30"
                      onClick={() => loadSession(session.id)}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">
                            {session.messages[0]?.content.slice(0, 30)}...
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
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
                          className="text-muted-foreground hover:text-destructive"
                        >
                          ×
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}

          {/* Chat Area */}
          <div className="flex-1 flex flex-col bg-gradient-to-b from-surface to-surface-sunken">
            <ScrollArea className="flex-1 p-6 chat-scroll-area">
              {messages.length === 0 && (
                <div className="text-center text-muted-foreground mt-8">
                  <div className="p-4 rounded-full bg-gradient-to-br from-purple-50 to-purple-100 w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                    <Sparkles className="h-8 w-8 text-purple-500" />
                  </div>
                  <h3 className="text-xl font-semibold text-foreground mb-2">Welcome to your AI Stylist!</h3>
                  <p className="mb-6 text-muted-foreground">Ask me anything about fashion, styling, or your wardrobe.</p>
                  <div className="space-y-3 max-w-md mx-auto">
                    <Button
                      variant="outline"
                      onClick={() => setMessage("What should I wear for a job interview?")}
                      className="w-full neomorphic-button"
                    >
                      Job interview outfit
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setMessage("How can I style my basic white t-shirt?")}
                      className="w-full neomorphic-button"
                    >
                      Style basics
                    </Button>
                    <Button
                      variant="outline"
                      onClick={generateOutfitSuggestions}
                      className="w-full neomorphic-button"
                    >
                      <TrendingUp className="h-4 w-4 mr-2" />
                      Get outfit suggestions
                    </Button>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                {messages.map((msg, index) => (
                  <div
                    key={index}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} ${
                      msg.role === 'user' ? 'chat-message-user' : 'chat-message-assistant'
                    }`}
                  >
                    <div
                      className={`max-w-[75%] p-4 rounded-2xl message-bubble ${
                        msg.role === 'user'
                          ? 'bg-gradient-to-br from-purple-500 to-purple-600 text-white shadow-lg message-bubble-user'
                          : 'bg-surface-raised text-foreground border border-border/50 shadow-sm message-bubble-assistant'
                      }`}
                    >
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                      <p className={`text-xs mt-2 ${
                        msg.role === 'user' ? 'text-purple-100' : 'text-muted-foreground'
                      }`}>
                        {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                ))}

                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-surface-raised p-4 rounded-2xl border border-border/50 shadow-sm">
                      <div className="flex items-center space-x-3">
                        <div className="chat-typing-indicator">
                          <div className="chat-typing-dot"></div>
                          <div className="chat-typing-dot"></div>
                          <div className="chat-typing-dot"></div>
                        </div>
                        <span className="text-sm text-muted-foreground">AI Stylist is thinking...</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div ref={messagesEndRef} />
            </ScrollArea>

            {/* Input Area */}
            <div className="border-t border-border/50 p-4 bg-surface-raised">
              <div className="flex space-x-3">
                <Input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Ask your AI stylist anything..."
                  disabled={isLoading}
                  className="flex-1 neomorphic-pressed border-0 focus:ring-2 focus:ring-purple-500/20"
                />
                <Button
                  onClick={sendMessage}
                  disabled={!message.trim() || isLoading}
                  size="sm"
                  className="neomorphic-button bg-gradient-to-br from-purple-500 to-purple-600 text-white hover:from-purple-600 hover:to-purple-700 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Panels */}
        <div className="border-t border-border/50 p-4 bg-surface-sunken">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Style Suggestions Panel */}
            <Card className="neomorphic-card">
              <CardHeader className="pb-3">
                <div className="flex items-center space-x-2">
                  <div className="p-1.5 rounded-full bg-gradient-to-br from-blue-100 to-blue-200">
                    <Lightbulb className="h-4 w-4 text-blue-600" />
                  </div>
                  <div>
                    <CardTitle className="text-sm font-semibold">Style Suggestions</CardTitle>
                    <p className="text-xs text-muted-foreground">Popular outfit ideas for different occasions</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex space-x-2">
                  <Input
                    value={suggestionInput}
                    onChange={(e) => setSuggestionInput(e.target.value)}
                    placeholder="Ask me about fashion, styling tips, or outfit ideas..."
                    className="flex-1 text-sm neomorphic-pressed border-0 focus:ring-2 focus:ring-blue-500/20"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSuggestionSubmit();
                      }
                    }}
                  />
                  <Button
                    onClick={handleSuggestionSubmit}
                    size="sm"
                    className="neomorphic-button bg-gradient-to-br from-blue-500 to-blue-600 text-white hover:from-blue-600 hover:to-blue-700"
                  >
                    <Send className="h-3 w-3" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {quickSuggestions.slice(0, 3).map((suggestion, index) => (
                    <Button
                      key={index}
                      variant="outline"
                      size="sm"
                      onClick={() => setSuggestionInput(suggestion)}
                      className="text-xs neomorphic-button"
                    >
                      {suggestion.slice(0, 20)}...
                    </Button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">Perfect for office meetings and professional events</p>
              </CardContent>
            </Card>

            {/* Style Tools Panel */}
            <Card className="neomorphic-card">
              <CardHeader className="pb-3">
                <div className="flex items-center space-x-2">
                  <div className="p-1.5 rounded-full bg-gradient-to-br from-green-100 to-green-200">
                    <Shirt className="h-4 w-4 text-green-600" />
                  </div>
                  <div>
                    <CardTitle className="text-sm font-semibold">Style Tools</CardTitle>
                    <p className="text-xs text-muted-foreground">Advanced styling features</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={generateOutfitSuggestions}
                    className="neomorphic-button text-xs"
                  >
                    <TrendingUp className="h-3 w-3 mr-1" />
                    Outfit Ideas
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setMessage("What colors work best for my skin tone?")}
                    className="neomorphic-button text-xs"
                  >
                    <Palette className="h-3 w-3 mr-1" />
                    Color Analysis
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setMessage("How do I build a capsule wardrobe?")}
                    className="neomorphic-button text-xs"
                  >
                    <User className="h-3 w-3 mr-1" />
                    Wardrobe Audit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setMessage("What's trending this season?")}
                    className="neomorphic-button text-xs"
                  >
                    <Sparkles className="h-3 w-3 mr-1" />
                    Trends
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">Outfit</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </Card>
    </div>
  );
}; 