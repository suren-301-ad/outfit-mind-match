import { GoogleGenerativeAI } from '@google/generative-ai';

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
  timestamp: Date;
}

export interface ChatResponse {
  content: string;
  confidence: number;
  processing_time: number;
  suggestions?: string[];
}

export class GeminiService {
  private genAI: GoogleGenerativeAI | null;
  private model: any;
  private chatHistory: ChatMessage[] = [];

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    
    if (!apiKey) {
      console.warn('⚠️ Gemini API key not configured. Chat features will be limited.');
      this.genAI = null;
      this.model = null;
    } else {
      console.log('✅ Gemini API configured for chat functionality');
      this.genAI = new GoogleGenerativeAI(apiKey);
      this.model = this.genAI.getGenerativeModel({ model: process.env.TEXT_MODEL_NAME || 'gemini-1.5-flash' });
    }
  }

  /**
   * Send a message to Gemini AI and get a fashion-focused response
   */
  async sendMessage(userMessage: string, context?: any): Promise<ChatResponse> {
    const startTime = Date.now();

    // Check if Gemini API is configured
    if (!this.genAI || !this.model) {
      return {
        content: this.getFallbackResponse(userMessage),
        confidence: 0.5,
        processing_time: Date.now() - startTime,
        suggestions: this.generateQuickSuggestions(userMessage)
      };
    }

    try {
      // Build the prompt with fashion context
      const systemPrompt = this.buildFashionPrompt(context);
      
      // Create chat session
      const chat = this.model.startChat({
        history: this.chatHistory.map(msg => ({
          role: msg.role,
          parts: [{ text: msg.content }]
        })),
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 1024,
        },
      });

      // Send the message with system prompt
      const fullPrompt = `${systemPrompt}\n\nUser: ${userMessage}`;
      const result = await chat.sendMessage(fullPrompt);
      const response = await result.response;
      const responseText = response.text();

      // Add to chat history
      const assistantMessage: ChatMessage = {
        role: 'model',
        content: responseText,
        timestamp: new Date()
      };

      this.chatHistory.push(
        { role: 'user', content: userMessage, timestamp: new Date() },
        assistantMessage
      );

      // Keep only last 10 messages to manage context
      if (this.chatHistory.length > 10) {
        this.chatHistory = this.chatHistory.slice(-10);
      }

      return {
        content: responseText,
        confidence: 0.9,
        processing_time: Date.now() - startTime,
        suggestions: this.generateQuickSuggestions(userMessage)
      };

    } catch (error) {
      console.error('Gemini API error:', error);
      
      // Fallback response
      return {
        content: this.getFallbackResponse(userMessage),
        confidence: 0.5,
        processing_time: Date.now() - startTime,
        suggestions: this.generateQuickSuggestions(userMessage)
      };
    }
  }

  /**
   * Build a fashion-focused system prompt
   */
  private buildFashionPrompt(context?: any): string {
    let prompt = `You are a professional fashion stylist and AI assistant specializing in clothing, style advice, and outfit coordination. 

Your expertise includes:
- Outfit suggestions for different occasions and weather conditions
- Color coordination and style matching
- Fashion trends and timeless style advice
- Body type and personal style recommendations
- Accessory pairing and styling tips
- Clothing care and maintenance advice

Always provide practical, actionable advice that considers:
- The user's personal style preferences
- Current weather conditions (if mentioned)
- The specific occasion or context
- Body type considerations
- Budget-friendly options when appropriate

Keep responses conversational, helpful, and fashion-forward. Include specific styling tips and explain your reasoning.`;

    // Add context-specific information
    if (context?.weather) {
      prompt += `\n\nCurrent weather context: ${JSON.stringify(context.weather)}`;
    }
    
    if (context?.userStyle) {
      prompt += `\n\nUser's style preference: ${context.userStyle}`;
    }

    return prompt;
  }

  /**
   * Generate quick follow-up suggestions based on user message
   */
  private generateQuickSuggestions(userMessage: string): string[] {
    const suggestions = [];
    const message = userMessage.toLowerCase();

    if (message.includes('interview') || message.includes('work')) {
      suggestions.push(
        "What colors work best for job interviews?",
        "How to style business casual outfits?",
        "What shoes should I wear to an interview?"
      );
    } else if (message.includes('date') || message.includes('romantic')) {
      suggestions.push(
        "What to wear for a first date?",
        "How to accessorize for date night?",
        "Date night outfit ideas for different venues"
      );
    } else if (message.includes('color') || message.includes('matching')) {
      suggestions.push(
        "How to create a color-coordinated outfit?",
        "What colors go well with navy blue?",
        "Color theory for fashion"
      );
    } else if (message.includes('summer') || message.includes('hot')) {
      suggestions.push(
        "Summer outfit ideas for hot weather",
        "How to stay stylish in the heat?",
        "Lightweight fabric recommendations"
      );
    } else {
      suggestions.push(
        "How to build a capsule wardrobe?",
        "What are the current fashion trends?",
        "How to accessorize a basic outfit?"
      );
    }

    return suggestions.slice(0, 3);
  }

  /**
   * Get a fallback response when AI is unavailable
   */
  private getFallbackResponse(userMessage: string): string {
    const message = userMessage.toLowerCase();
    
    if (message.includes('interview') || message.includes('job')) {
      return "For job interviews, I recommend a classic business professional look with a well-fitted blazer, conservative colors like navy or black, and closed-toe shoes. It's better to be slightly overdressed than underdressed!";
    }
    
    if (message.includes('date') || message.includes('romantic')) {
      return "For date night, consider the venue and your personal style. A midi dress with heels works for most occasions, or try dark jeans with a silk blouse and statement jewelry. Choose colors that complement your skin tone!";
    }
    
    if (message.includes('color') || message.includes('navy')) {
      return "Navy blue is incredibly versatile! It pairs beautifully with white, cream, blush pink, gold, camel, and even bright colors like coral or yellow. For a sophisticated look, try navy with nude tones.";
    }
    
    if (message.includes('summer') || message.includes('hot')) {
      return "For hot weather, focus on breathable fabrics like linen, cotton, and lightweight blends. Try flowy midi dresses, wide-leg trousers with tank tops, or linen shirts with shorts. Light colors reflect heat!";
    }
    
    return "That's a great fashion question! I'd recommend considering your body type, the occasion, and your personal style preferences. Would you like me to provide more specific suggestions based on any particular event or look you're going for?";
  }

  /**
   * Clear chat history
   */
  clearHistory(): void {
    this.chatHistory = [];
  }

  /**
   * Get chat history
   */
  getHistory(): ChatMessage[] {
    return [...this.chatHistory];
  }

  /**
   * Analyze outfit from image (if image is provided)
   */
  async analyzeOutfitFromImage(imageBase64: string, userMessage?: string): Promise<ChatResponse> {
    const startTime = Date.now();

    // Check if Gemini API is configured
    if (!this.genAI || !this.model) {
      return {
        content: "I can see your outfit! To provide the best styling advice, please describe what you're wearing or ask a specific question about your look.",
        confidence: 0.6,
        processing_time: Date.now() - startTime,
        suggestions: [
          "How does this outfit look?",
          "What accessories would work with this?",
          "How can I improve this outfit?"
        ]
      };
    }

    try {
      // For now, we'll use the text-based model
      // In the future, you could use gemini-pro-vision for image analysis
      const prompt = userMessage || "Please analyze this outfit and provide styling advice.";
      
      return await this.sendMessage(prompt);
    } catch (error) {
      console.error('Outfit analysis error:', error);
      return {
        content: "I can see your outfit! To provide the best styling advice, please describe what you're wearing or ask a specific question about your look.",
        confidence: 0.6,
        processing_time: Date.now() - startTime,
        suggestions: [
          "How does this outfit look?",
          "What accessories would work with this?",
          "How can I improve this outfit?"
        ]
      };
    }
  }
} 