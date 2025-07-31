import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/lib/api';
import { 
  Send, 
  Sparkles, 
  Palette, 
  Shirt, 
  Sun, 
  Cloud, 
  Snowflake,
  Heart,
  MessageSquare,
  Camera,
  Wand2,
  Upload,
  Check,
  X,
  RefreshCw,
  Lock
} from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface StyleSuggestion {
  id: string;
  title: string;
  description: string;
  items: string[];
  occasion: string;
  season: string;
  style: string;
}

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  category: string;
}

interface ColorPalette {
  id: string;
  name: string;
  colors: string[];
  description: string;
  bestFor: string;
}

const AIStyleAssistant = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { toast } = useToast();
  
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (isAuthenticated) {
      return [{
        id: '1',
        role: 'assistant',
        content: "Hello! I'm your AI Style Assistant. I can help you with outfit suggestions, color combinations, styling tips, and fashion advice. What would you like to know about?",
        timestamp: new Date()
      }];
    } else {
      return [{
        id: '1',
        role: 'assistant',
        content: "👋 Welcome to the AI Style Assistant! To get personalized fashion advice and chat with me, please sign in to your account. I can help you with outfit suggestions, styling tips, and much more!",
        timestamp: new Date()
      }];
    }
  });
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [currentQuizStep, setCurrentQuizStep] = useState(0);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [styleResult, setStyleResult] = useState<string | null>(null);

  // Debug: Log authentication status
  useEffect(() => {
    console.log('Auth status:', { isAuthenticated, user });
  }, [isAuthenticated, user]);

  // Update welcome message when authentication status changes
  useEffect(() => {
    if (messages.length === 1) {
      setMessages([{
        id: '1',
        role: 'assistant',
        content: isAuthenticated 
          ? "Hello! I'm your AI Style Assistant. I can help you with outfit suggestions, color combinations, styling tips, and fashion advice. What would you like to know about?"
          : "👋 Welcome to the AI Style Assistant! To get personalized fashion advice and chat with me, please sign in to your account. I can help you with outfit suggestions, styling tips, and much more!",
        timestamp: new Date()
      }]);
    }
  }, [isAuthenticated]);

  const quickSuggestions = [
    {
      id: '1',
      title: 'Business Casual Look',
      description: 'Perfect for office meetings and professional events',
      items: ['Blazer', 'Dress shirt', 'Tailored trousers', 'Leather shoes'],
      occasion: 'Work',
      season: 'All seasons',
      style: 'Professional'
    },
    {
      id: '2',
      title: 'Weekend Comfort',
      description: 'Relaxed yet stylish for casual outings',
      items: ['Cozy sweater', 'Dark jeans', 'White sneakers', 'Crossbody bag'],
      occasion: 'Casual',
      season: 'Fall/Winter',
      style: 'Casual'
    },
    {
      id: '3',
      title: 'Date Night Elegant',
      description: 'Sophisticated and romantic for special evenings',
      items: ['Little black dress', 'Heels', 'Statement jewelry', 'Clutch'],
      occasion: 'Date',
      season: 'All seasons',
      style: 'Elegant'
    }
  ];

  const colorPalettes: ColorPalette[] = [
    {
      id: '1',
      name: 'Classic Neutrals',
      colors: ['#000000', '#FFFFFF', '#8B7355', '#A0A0A0', '#F5F5DC'],
      description: 'Timeless and versatile colors that work for any occasion',
      bestFor: 'Professional settings, everyday wear'
    },
    {
      id: '2',
      name: 'Warm Earth Tones',
      colors: ['#8B4513', '#CD853F', '#F4A460', '#DEB887', '#D2691E'],
      description: 'Rich, warm colors inspired by nature',
      bestFor: 'Autumn outfits, casual wear'
    },
    {
      id: '3',
      name: 'Cool Blues',
      colors: ['#000080', '#4169E1', '#87CEEB', '#B0C4DE', '#F0F8FF'],
      description: 'Calming and sophisticated blue tones',
      bestFor: 'Summer wear, professional attire'
    },
    {
      id: '4',
      name: 'Jewel Tones',
      colors: ['#800080', '#DC143C', '#FF8C00', '#228B22', '#4B0082'],
      description: 'Bold and luxurious colors for statement looks',
      bestFor: 'Evening wear, special occasions'
    },
    {
      id: '5',
      name: 'Pastel Dreams',
      colors: ['#FFB6C1', '#E6E6FA', '#F0FFF0', '#FFF8DC', '#FFEFD5'],
      description: 'Soft and feminine pastel shades',
      bestFor: 'Spring outfits, romantic looks'
    }
  ];

  const quizQuestions: QuizQuestion[] = [
    {
      id: '1',
      question: 'What describes your ideal weekend outfit?',
      options: ['Comfortable jeans and a cozy sweater', 'A flowy dress with sandals', 'Tailored pants and a crisp shirt', 'Bold patterns and statement pieces'],
      category: 'lifestyle'
    },
    {
      id: '2',
      question: 'Which color palette appeals to you most?',
      options: ['Black, white, and neutrals', 'Bright and bold colors', 'Soft pastels and earth tones', 'Classic blues and grays'],
      category: 'color'
    },
    {
      id: '3',
      question: 'What\'s your approach to accessories?',
      options: ['Less is more - simple and classic', 'The more the merrier - I love statement pieces', 'Natural and organic materials', 'Structured and polished accessories'],
      category: 'accessories'
    },
    {
      id: '4',
      question: 'Which fashion icon inspires you?',
      options: ['Audrey Hepburn - timeless elegance', 'Frida Kahlo - bold and artistic', 'Kate Middleton - polished and classic', 'Zendaya - trendy and experimental'],
      category: 'inspiration'
    },
    {
      id: '5',
      question: 'What\'s most important in your wardrobe?',
      options: ['Quality basics that last', 'Unique pieces that express personality', 'Professional pieces for work', 'Trendy items that make a statement'],
      category: 'priority'
    }
  ];

  const quickQuestions = [
    "What should I wear for a job interview?",
    "How to style business casual?",
    "What colors go well with navy blue?",
    "Summer outfit ideas for hot weather",
    "How to accessorize a basic outfit?",
    "What's trending in fashion right now?",
    "What should I add to my outfit today?"
  ];

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;

    if (!isAuthenticated) {
      toast({
        title: "Sign in to continue",
        description: "Please sign in to get AI styling advice and personalized recommendations.",
      });
      navigate('/signin', { state: { from: { pathname: '/ai-stylist' } } });
      return;
    }

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: newMessage,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setNewMessage('');
    setIsTyping(true);

    try {
      console.log('🔍 Debug: Starting API call...');
      console.log('🔍 Debug: User authenticated:', api.isAuthenticated());
      console.log('🔍 Debug: Access token:', api.getCurrentUserFromToken() ? 'Present' : 'Missing');
      
      // Get user context for better AI responses
      const context = {
        userStyle: 'casual', // You can get this from user profile
        weather: null // You can get this from weather service
      };

      const response = await api.sendGeminiMessage(newMessage, context);
      console.log('✅ API response received:', response);
      
      if (response.success && response.data) {
        const aiResponse: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: response.data.content || response.data.message || 'I received your message but had trouble processing it.',
          timestamp: new Date()
        };
        setMessages(prev => [...prev, aiResponse]);
      } else {
        throw new Error(response.message || 'Failed to get AI response');
      }
    } catch (error: any) {
      console.error('❌ Gemini API error:', error);
      console.error('❌ Error details:', {
        message: error.message,
        stack: error.stack,
        response: error.response
      });
      
      // Check if it's an authentication error
      if (error.message?.includes('Access token is required') || error.message?.includes('401')) {
        toast({
          title: "Authentication Required",
          description: "Please sign in to use the AI chat feature.",
          variant: "destructive",
        });
        
        const authMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: "Please sign in to your account to use the AI chat feature. You can sign in using the test account: test@example.com / Test123!",
          timestamp: new Date()
        };
        setMessages(prev => [...prev, authMsg]);
      } else {
        // Fallback to local response
        const aiResponse: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: generateAIResponse(newMessage),
          timestamp: new Date()
        };
        setMessages(prev => [...prev, aiResponse]);
        
        toast({
          title: "AI Service Unavailable",
          description: "Using fallback responses. Please try again later.",
          variant: "destructive",
        });
      }
    } finally {
      setIsTyping(false);
    }
  };

  const generateAIResponse = (userInput: string): string => {
    const input = userInput.toLowerCase();
    
    if (input.includes('interview') || input.includes('job')) {
      return "For a job interview, I recommend a classic business professional look: a well-fitted blazer with matching trousers or a professional dress, conservative colors like navy, black, or gray, closed-toe shoes, and minimal accessories. Remember, it's better to be slightly overdressed than underdressed!";
    }
    
    if (input.includes('date') || input.includes('romantic')) {
      return "For a date night, consider the venue and your personal style. A midi dress with heels works for most occasions, or try dark jeans with a silk blouse and statement jewelry. Choose colors that complement your skin tone - jewel tones are universally flattering!";
    }
    
    if (input.includes('color') || input.includes('navy')) {
      return "Navy blue is incredibly versatile! It pairs beautifully with white, cream, blush pink, gold, camel, and even bright colors like coral or yellow. For a sophisticated look, try navy with nude tones, or go bold with navy and emerald green.";
    }
    
    if (input.includes('summer') || input.includes('hot')) {
      return "For hot weather, focus on breathable fabrics like linen, cotton, and lightweight blends. Try flowy midi dresses, wide-leg trousers with tank tops, or linen shirts with shorts. Light colors reflect heat, and don't forget a stylish hat and sunglasses!";
    }
    
    if (input.includes('add to my outfit today') || input.includes('what should i add')) {
      return "A watch! A classic timepiece is the perfect finishing touch to any outfit. It adds sophistication, shows attention to detail, and is both functional and stylish. Whether you choose a leather strap for casual looks or a metal bracelet for more formal occasions, a watch instantly elevates your style and shows you value both fashion and punctuality.";
    }
    
    return "That's a great question! I'd recommend considering your body type, the occasion, and your personal style preferences. Would you like me to provide more specific suggestions based on any particular event or look you're going for?";
  };

  const handleQuickQuestion = (question: string) => {
    if (!isAuthenticated) {
      toast({
        title: "Sign in to continue",
        description: "Please sign in to ask questions and get personalized advice.",
      });
      navigate('/signin', { state: { from: { pathname: '/ai-stylist' } } });
      return;
    }

    // Add user message
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: question,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsTyping(true);

    // Simulate thinking time with a delay
    setTimeout(() => {
      // Generate response using local fallback
      const aiResponse: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: generateAIResponse(question),
        timestamp: new Date()
      };

      setMessages(prev => [...prev, aiResponse]);
      setIsTyping(false);
    }, 1500); // 1.5 second delay to simulate thinking
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!isAuthenticated) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to upload images.",
        variant: "destructive",
      });
      navigate('/signin');
      return;
    }
    
    const file = event.target.files?.[0];
    if (file) {
      // Show the uploaded image immediately
      const reader = new FileReader();
      reader.onload = (e) => {
        setUploadedImage(e.target?.result as string);
      };
      reader.readAsDataURL(file);

      // Analyze the outfit with Gemini
      try {
        const response = await api.analyzeOutfitWithGemini(file, "Please analyze this outfit and provide styling advice.");
        
        if (response.success && response.data) {
          // Add AI analysis to chat
          const aiResponse: ChatMessage = {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: response.data.content,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, aiResponse]);
        }
      } catch (error) {
        console.error('Outfit analysis error:', error);
        toast({
          title: "Analysis Failed",
          description: "Could not analyze outfit. Please try again.",
          variant: "destructive",
        });
      }
    }
  };

  const handleQuizAnswer = (questionId: string, answer: string) => {
    if (!isAuthenticated) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to take the quiz.",
        variant: "destructive",
      });
      navigate('/signin');
      return;
    }
    setQuizAnswers(prev => ({ ...prev, [questionId]: answer }));
    
    if (currentQuizStep < quizQuestions.length - 1) {
      setCurrentQuizStep(prev => prev + 1);
    } else {
      // Quiz completed, calculate result
      setQuizCompleted(true);
      calculateStyleResult();
    }
  };

  const calculateStyleResult = () => {
    const answers = Object.values(quizAnswers);
    
    // Simple logic to determine style based on answers
    const minimalistAnswers = answers.filter(answer => 
      answer.includes('simple') || answer.includes('classic') || answer.includes('Audrey') || answer.includes('basics')
    ).length;
    
    const boldAnswers = answers.filter(answer => 
      answer.includes('bold') || answer.includes('statement') || answer.includes('Frida') || answer.includes('trendy')
    ).length;
    
    const professionalAnswers = answers.filter(answer => 
      answer.includes('tailored') || answer.includes('professional') || answer.includes('Kate') || answer.includes('structured')
    ).length;
    
    if (minimalistAnswers >= 3) {
      setStyleResult('Classic Minimalist');
    } else if (boldAnswers >= 3) {
      setStyleResult('Bold & Expressive');
    } else if (professionalAnswers >= 3) {
      setStyleResult('Professional Chic');
    } else {
      setStyleResult('Eclectic Mix');
    }
  };

  const resetQuiz = () => {
    if (!isAuthenticated) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to reset the quiz.",
        variant: "destructive",
      });
      navigate('/signin');
      return;
    }
    setQuizAnswers({});
    setCurrentQuizStep(0);
    setQuizCompleted(false);
    setStyleResult(null);
  };

  const clearChat = async () => {
    if (!isAuthenticated) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to clear chat history.",
        variant: "destructive",
      });
      navigate('/signin');
      return;
    }

    try {
      await api.clearGeminiChatHistory();
      setMessages([
        {
          id: '1',
          role: 'assistant',
          content: "Hello! I'm your AI Style Assistant. I can help you with outfit suggestions, color combinations, styling tips, and fashion advice. What would you like to know about?",
          timestamp: new Date()
        }
      ]);
      toast({
        title: "Chat Cleared",
        description: "Chat history has been cleared successfully.",
      });
    } catch (error) {
      console.error('Clear chat error:', error);
      toast({
        title: "Error",
        description: "Failed to clear chat history. Please try again.",
        variant: "destructive",
      });
    }
  };

  const loadChatHistory = async () => {
    if (!isAuthenticated) return;

    try {
      const response = await api.getGeminiChatHistory();
      if (response.success && response.data?.messages) {
        setMessages(response.data.messages);
      }
    } catch (error) {
      console.error('Load chat history error:', error);
    }
  };

  // Load chat history on component mount
  useEffect(() => {
    loadChatHistory();
  }, [isAuthenticated]);

  return (
    <div className="min-h-screen bg-background">
      <div className="md:ml-64 p-4 sm:p-6">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-6 sm:mb-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
              <div className="w-10 h-10 neomorphic-card flex items-center justify-center">
                <Wand2 className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-foreground">AI Style Assistant</h1>
                <p className="text-sm sm:text-base text-muted-foreground">Get personalized fashion advice and styling tips</p>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-4 sm:gap-6 mb-6">
            {/* Chat Section */}
            <div className="lg:col-span-2">
              <Card className="neomorphic-card h-[500px] sm:h-[600px] flex flex-col">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Avatar className="w-8 h-8">
                        <AvatarFallback className="bg-primary text-primary-foreground">
                          <Sparkles className="w-4 h-4" />
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <CardTitle className="text-base sm:text-lg">Style Chat</CardTitle>
                        <CardDescription className="text-xs sm:text-sm">Ask me anything about fashion and style</CardDescription>
                      </div>
                    </div>
                    {isAuthenticated && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={clearChat}
                        className="text-xs"
                      >
                        <RefreshCw className="w-3 h-3 mr-1" />
                        Clear Chat
                      </Button>
                    )}
                  </div>
                </CardHeader>
                
                <CardContent className="flex-1 flex flex-col">
                  {/* Messages */}
                  {/* Debug info - remove in production */}
                    
                  <div className="flex-1 overflow-y-auto mb-4 space-y-4 px-1 max-h-[57vh]">
                    {messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[85%] sm:max-w-[80%] p-3 rounded-lg ${
                            message.role === 'user'
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted text-foreground'
                          }`}
                        >
                          <p className="text-xs sm:text-sm">{message.content}</p>
                          <span className="text-xs opacity-70 mt-1 block">
                            {message.timestamp ? new Date(message.timestamp).toLocaleTimeString() : ''}
                          </span>
                        </div>
                      </div>
                    ))}
                    
                    {isTyping && (
                      <div className="flex justify-start">
                        <div className="bg-muted p-3 rounded-lg">
                          <div className="flex gap-1">
                            <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"></div>
                            <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                            <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>



                  {/* Input */}
                  <div className="flex gap-2">
                    <div className="flex-1 relative">
                      <Textarea
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder={isAuthenticated ? "Ask me about fashion, styling tips, or outfit ideas..." : "Please sign in to chat with AI..."}
                        className="flex-1 min-h-[40px] max-h-[100px] text-sm resize-none"
                        disabled={!isAuthenticated}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey && isAuthenticated) {
                            e.preventDefault();
                            handleSendMessage();
                          }
                        }}
                      />
                    </div>
                    {isAuthenticated ? (
                      <Button 
                        onClick={handleSendMessage}
                        disabled={!newMessage.trim() || isTyping}
                        className="self-end p-2 sm:p-3"
                        size="sm"
                      >
                        <Send className="w-4 h-4" />
                      </Button>
                    ) : (
                      <Button 
                        onClick={() => navigate('/signin')}
                        className="self-end p-2 sm:p-3"
                        size="sm"
                      >
                        Sign In
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar - Quick Questions only */}
            <div className="space-y-4 sm:space-y-6">
              <Card className="neomorphic-card">
                <CardHeader>
                  <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5" />
                    Quick Questions
                  </CardTitle>
                  <CardDescription className="text-xs sm:text-sm">Tap to ask common styling questions</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {quickQuestions.map((question, index) => (
                    <Button
                      key={index}
                      variant="outline"
                      size="sm"
                      onClick={() => handleQuickQuestion(question)}
                      className="w-full justify-start text-left h-auto py-2 px-3 text-xs sm:text-sm"
                    >
                      {question}
                    </Button>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Style Suggestions and Style Tools - Horizontal Layout under chat */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            {/* Style Suggestions */}
            <Card className="neomorphic-card">
              <CardHeader>
                <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                  <Palette className="w-4 h-4 sm:w-5 sm:h-5" />
                  Style Suggestions
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">Popular outfit ideas for different occasions</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 sm:space-y-4">
                {quickSuggestions.map((suggestion) => (
                  <div key={suggestion.id} className="p-3 bg-muted rounded-lg">
                    <h4 className="font-semibold text-xs sm:text-sm mb-2">{suggestion.title}</h4>
                    <p className="text-xs text-muted-foreground mb-2">{suggestion.description}</p>
                    <div className="flex flex-wrap gap-1 mb-2">
                      {suggestion.items.map((item, index) => (
                        <Badge key={index} variant="secondary" className="text-xs">
                          {item}
                        </Badge>
                      ))}
                    </div>
                    <div className="flex flex-col sm:flex-row sm:justify-between text-xs text-muted-foreground gap-1">
                      <span>{suggestion.occasion}</span>
                      <span>{suggestion.season}</span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Style Tools */}
            <Card className="neomorphic-card">
              <CardHeader>
                <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                  <Shirt className="w-4 h-4 sm:w-5 sm:h-5" />
                  Style Tools
                </CardTitle>
                <CardDescription>Advanced styling features</CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="outfit" className="w-full">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="outfit" className="text-xs">
                      <Camera className="w-3 h-3 mr-1" />
                      Outfit
                    </TabsTrigger>
                    <TabsTrigger value="colors" className="text-xs">
                      <Palette className="w-3 h-3 mr-1" />
                      Colors
                    </TabsTrigger>
                    <TabsTrigger value="quiz" className="text-xs">
                      <Heart className="w-3 h-3 mr-1" />
                      Quiz
                    </TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="outfit" className="space-y-4 mt-4">
                    {!uploadedImage ? (
                      <div className="border-2 border-dashed border-muted-foreground rounded-lg p-4 text-center">
                        <Camera className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                        <p className="text-sm text-muted-foreground mb-2">
                          Upload an outfit photo for AI styling advice
                        </p>
                        {isAuthenticated ? (
                          <div className="flex flex-col gap-2">
                            <label htmlFor="outfit-upload" className="cursor-pointer">
                              <Button variant="outline" size="sm" className="w-full" asChild>
                                <span>
                                  <Upload className="w-3 h-3 mr-1" />
                                  Upload Photo
                                </span>
                              </Button>
                            </label>
                            <input
                              id="outfit-upload"
                              type="file"
                              accept="image/*"
                              onChange={handleImageUpload}
                              className="hidden"
                            />
                          </div>
                        ) : (
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="w-full" 
                            disabled 
                            onClick={() => navigate('/signin')}
                          >
                            <Lock className="w-3 h-3 mr-2" />
                            Sign in to Upload
                          </Button>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="relative">
                          <img 
                            src={uploadedImage} 
                            alt="Uploaded outfit" 
                            className="w-full h-32 object-cover rounded-lg"
                          />
                          <Button
                            variant="destructive"
                            size="sm"
                            className="absolute top-1 right-1 h-6 w-6 p-0"
                            onClick={() => setUploadedImage(null)}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                        <div className="bg-muted p-3 rounded-lg">
                          <h4 className="font-semibold text-sm mb-1">AI Styling Advice:</h4>
                          <p className="text-xs text-muted-foreground">
                            Great outfit! To enhance this look, try adding a statement necklace 
                            and switch to darker shoes for a more polished appearance. The color 
                            combination works well for both casual and semi-formal occasions.
                          </p>
                        </div>
                      </div>
                    )}
                  </TabsContent>
                  
                  <TabsContent value="colors" className="space-y-4 mt-4">
                    <div className="space-y-3">
                      <div className="text-sm font-medium">Color Palettes</div>
                      {colorPalettes.map((palette) => (
                        <div key={palette.id} className="bg-muted p-3 rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-semibold text-sm">{palette.name}</h4>
                          </div>
                          <div className="flex gap-1 mb-2">
                            {palette.colors.map((color, index) => (
                              <div
                                key={index}
                                className="w-6 h-6 rounded border border-border"
                                style={{ backgroundColor: color }}
                              />
                            ))}
                          </div>
                          <p className="text-xs text-muted-foreground mb-1">
                            {palette.description}
                          </p>
                          <p className="text-xs text-muted-foreground font-medium">
                            Best for: {palette.bestFor}
                          </p>
                        </div>
                      ))}
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="quiz" className="space-y-4 mt-4">
                    {!quizCompleted ? (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">Style Quiz</span>
                          <Badge variant="outline" className="text-xs">
                            {currentQuizStep + 1}/{quizQuestions.length}
                          </Badge>
                        </div>
                        
                        <div className="bg-muted p-3 rounded-lg">
                          <h4 className="font-semibold text-sm mb-3">
                            {quizQuestions[currentQuizStep].question}
                          </h4>
                          {isAuthenticated ? (
                            <div className="space-y-2">
                              {quizQuestions[currentQuizStep].options.map((option, index) => (
                                <Button
                                  key={index}
                                  variant="outline"
                                  size="sm"
                                  className="w-full justify-start text-left h-auto py-2 px-3 text-xs"
                                  onClick={() => handleQuizAnswer(quizQuestions[currentQuizStep].id, option)}
                                >
                                  {option}
                                </Button>
                              ))}
                            </div>
                          ) : (
                            <div className="space-y-2">
                              <div className="text-center py-4">
                                <Lock className="w-6 h-6 mx-auto mb-2 text-muted-foreground" />
                                <p className="text-xs text-muted-foreground mb-3">
                                  Sign in to take the style quiz and get personalized results
                                </p>
                                <Button 
                                  size="sm" 
                                  onClick={() => navigate('/signin')}
                                  className="bg-primary text-primary-foreground hover:bg-primary-soft"
                                >
                                  Sign In to Continue
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">Quiz Complete!</span>
                          {isAuthenticated && (
                            <Button variant="outline" size="sm" onClick={resetQuiz}>
                              <RefreshCw className="w-3 h-3 mr-1" />
                              Retake
                            </Button>
                          )}
                        </div>
                        
                        <div className="bg-primary/10 p-3 rounded-lg">
                          <div className="flex items-center gap-2 mb-2">
                            <Check className="w-4 h-4 text-primary" />
                            <h4 className="font-semibold text-sm">Your Style: {styleResult}</h4>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {styleResult === 'Classic Minimalist' && 
                              "You prefer timeless, simple pieces that never go out of style. Focus on quality basics in neutral colors."
                            }
                            {styleResult === 'Bold & Expressive' && 
                              "You love making a statement with your clothes. Embrace bold colors, patterns, and unique accessories."
                            }
                            {styleResult === 'Professional Chic' && 
                              "You value polished, sophisticated looks. Invest in well-tailored pieces and structured accessories."
                            }
                            {styleResult === 'Eclectic Mix' && 
                              "You enjoy mixing different styles and trends. Don't be afraid to experiment with various looks."
                            }
                          </p>
                        </div>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIStyleAssistant;