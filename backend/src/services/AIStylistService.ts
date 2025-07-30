import axios from 'axios';

export interface StylistMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface StylistSession {
  id: string;
  userId: string;
  messages: StylistMessage[];
  context: {
    userStyle: string;
    preferences: string[];
    wardrobe: any[];
    weather?: any;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface StylistResponse {
  message: string;
  suggestions?: string[];
  outfitIdeas?: any[];
  confidence: number;
  reasoning: string;
}

export class AIStylistService {
  private apiKey: string;
  private endpoint: string;
  private model: string;

  constructor() {
    this.apiKey = process.env.GOOGLE_AI_STUDIO_API_KEY || '';
    this.endpoint = process.env.GOOGLE_AI_STUDIO_ENDPOINT || 'https://generativelanguage.googleapis.com';
    this.model = process.env.TEXT_MODEL_NAME || 'gemini-1.5-flash';
    
    if (!this.apiKey) {
      console.warn('⚠️ Google AI Studio API key not configured. AI Stylist features will be limited.');
    } else {
      console.log('✅ Gemini API configured for AI Stylist');
    }
  }

  // Generate a stylist response using Gemini API
  async generateStylistResponse(
    userMessage: string,
    context: {
      userStyle: string;
      preferences: string[];
      wardrobe: any[];
      weather?: any;
      conversationHistory: StylistMessage[];
    }
  ): Promise<StylistResponse> {
    if (!this.apiKey) {
      return this.getFallbackResponse(userMessage, context);
    }

    try {
      const prompt = this.buildStylistPrompt(userMessage, context);
      
      const response = await axios.post(
        `${this.endpoint}/v1beta/models/${this.model}:generateContent`,
        {
          contents: [{
            parts: [{
              text: prompt
            }]
          }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 1024,
            topP: 0.8,
            topK: 40
          }
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': this.apiKey
          },
          timeout: 30000
        }
      );

      const generatedText = response.data.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (!generatedText) {
        throw new Error('No response generated from AI model');
      }

      return this.parseStylistResponse(generatedText);
    } catch (error) {
      console.error('AI Stylist API error:', error);
      return this.getFallbackResponse(userMessage, context);
    }
  }

  // Build a comprehensive prompt for the AI stylist
  private buildStylistPrompt(
    userMessage: string,
    context: {
      userStyle: string;
      preferences: string[];
      wardrobe: any[];
      weather?: any;
      conversationHistory: StylistMessage[];
    }
  ): string {
    const { userStyle, preferences, wardrobe, weather, conversationHistory } = context;

    // Build wardrobe summary
    const wardrobeSummary = this.buildWardrobeSummary(wardrobe);
    
    // Build conversation history
    const conversationHistoryText = conversationHistory
      .slice(-5) // Last 5 messages for context
      .map(msg => `${msg.role === 'user' ? 'User' : 'Stylist'}: ${msg.content}`)
      .join('\n');

    // Build weather context
    const weatherContext = weather ? `
Current Weather:
- Temperature: ${weather.temperature}°C
- Condition: ${weather.condition}
- Humidity: ${weather.humidity}%
` : '';

    return `You are an expert AI fashion stylist with deep knowledge of current trends, styling techniques, and personal fashion advice. You help users create amazing outfits and develop their personal style.

CONTEXT:
User Profile:
- Style Preference: ${userStyle}
- Color Preferences: ${preferences.join(', ')}
- Wardrobe Items: ${wardrobeSummary}

${weatherContext}

Recent Conversation:
${conversationHistoryText}

CURRENT REQUEST: "${userMessage}"

INSTRUCTIONS:
1. Provide personalized, actionable fashion advice
2. Consider the user's style preferences, wardrobe, and weather
3. Suggest specific outfit combinations when relevant
4. Offer styling tips and techniques
5. Be encouraging and positive
6. Keep responses conversational but professional
7. If the user has no wardrobe items, suggest what they should add first
8. Consider current fashion trends and timeless style principles

RESPONSE FORMAT:
- Start with a warm, personalized greeting
- Address their specific question or concern
- Provide 2-3 specific suggestions or tips
- End with an encouraging note or next step

Remember: You're not just giving advice, you're helping someone feel confident and stylish!`;
  }

  // Build a summary of the user's wardrobe
  private buildWardrobeSummary(wardrobe: any[]): string {
    if (!wardrobe || wardrobe.length === 0) {
      return 'No items in wardrobe yet';
    }

    const categories = wardrobe.reduce((acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const colors = [...new Set(wardrobe.map(item => item.primary_color))];
    
    return `Total items: ${wardrobe.length}
Categories: ${Object.entries(categories).map(([cat, count]) => `${cat} (${count})`).join(', ')}
Colors: ${colors.join(', ')}`;
  }

  // Parse the AI response into structured format
  private parseStylistResponse(response: string): StylistResponse {
    // Try to extract structured information if available
    const suggestions: string[] = [];
    const outfitIdeas: any[] = [];
    
    // Look for bullet points or numbered lists
    const lines = response.split('\n');
    lines.forEach(line => {
      const trimmed = line.trim();
      if (trimmed.match(/^[-•*]\s/) || trimmed.match(/^\d+\.\s/)) {
        suggestions.push(trimmed.replace(/^[-•*]\s/, '').replace(/^\d+\.\s/, ''));
      }
    });

    return {
      message: response,
      suggestions: suggestions.length > 0 ? suggestions : undefined,
      outfitIdeas: outfitIdeas.length > 0 ? outfitIdeas : undefined,
      confidence: 0.8,
      reasoning: 'AI-generated response based on user context and preferences'
    };
  }

  // Fallback response when AI is not available
  private getFallbackResponse(
    userMessage: string,
    context: {
      userStyle: string;
      preferences: string[];
      wardrobe: any[];
      weather?: any;
      conversationHistory: StylistMessage[];
    }
  ): StylistResponse {
    const { userStyle, preferences, wardrobe } = context;
    
    const responses = [
      `I'd love to help you with your style questions! I can see you prefer ${userStyle} style and have ${wardrobe.length} items in your wardrobe.`,
      `Great question! As your personal stylist, I'm here to help you make the most of your ${userStyle} wardrobe.`,
      `I'm excited to help you with your fashion choices! Your ${userStyle} aesthetic is wonderful, and I can see you have some great pieces to work with.`,
      `Thanks for reaching out! I'm here to help you style your ${userStyle} wardrobe and make confident fashion choices.`
    ];

    const randomResponse = responses[Math.floor(Math.random() * responses.length)];
    
    return {
      message: randomResponse + " What specific style advice are you looking for today?",
      confidence: 0.5,
      reasoning: 'Fallback response - AI service not configured'
    };
  }

  // Generate outfit suggestions based on context
  async generateOutfitSuggestions(
    context: {
      userStyle: string;
      preferences: string[];
      wardrobe: any[];
      weather?: any;
      occasion?: string;
    }
  ): Promise<StylistResponse> {
    const { userStyle, preferences, wardrobe, weather, occasion } = context;

    if (!this.apiKey) {
      return this.getFallbackOutfitResponse(context);
    }

    try {
      const prompt = `You are an expert fashion stylist creating personalized outfit suggestions. 

USER PROFILE:
- Style Preference: ${userStyle}
- Color Preferences: ${preferences.join(', ')}
- Occasion: ${occasion || 'casual daily'}
- Weather: ${weather ? `${weather.temperature}°C, ${weather.condition}, ${weather.humidity}% humidity` : 'unknown'}

WARDROBE ANALYSIS:
${this.buildWardrobeSummary(wardrobe)}

TASK: Create 3 complete outfit suggestions that are:
1. Perfectly matched to their ${userStyle} style
2. Appropriate for ${occasion || 'casual daily'} occasion
3. Weather-appropriate (${weather ? `${weather.temperature}°C, ${weather.condition}` : 'any weather'})
4. Using their available wardrobe items
5. Including specific styling tips and techniques

RESPONSE FORMAT:
For each outfit, provide:
🎯 Outfit Name: [Creative, descriptive name]
👕 Items: [Specific items from their wardrobe]
💡 Styling Tips: [2-3 specific tips for this outfit]
✨ Why This Works: [Why it matches their style and occasion]

Make each suggestion unique and practical. If they have limited wardrobe items, suggest what to add for complete outfits.`;

      const response = await axios.post(
        `${this.endpoint}/v1beta/models/${this.model}:generateContent`,
        {
          contents: [{
            parts: [{
              text: prompt
            }]
          }],
          generationConfig: {
            temperature: 0.8,
            maxOutputTokens: 1024,
            topP: 0.9,
            topK: 40
          }
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': this.apiKey
          },
          timeout: 30000
        }
      );

      const generatedText = response.data.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (!generatedText) {
        throw new Error('No outfit suggestions generated');
      }

      return {
        message: generatedText,
        confidence: 0.8,
        reasoning: 'AI-generated outfit suggestions based on wardrobe and preferences'
      };
    } catch (error) {
      console.error('Outfit suggestion generation error:', error);
      return this.getFallbackOutfitResponse(context);
    }
  }

  // Fallback outfit response
  private getFallbackOutfitResponse(context: {
    userStyle: string;
    preferences: string[];
    wardrobe: any[];
    weather?: any;
    occasion?: string;
  }): StylistResponse {
    const { userStyle, wardrobe } = context;
    
    const suggestions = [
      `I'd love to help you create some ${userStyle} outfits! You have ${wardrobe.length} items in your wardrobe to work with.`,
      `Let's put together some great ${userStyle} looks using your wardrobe pieces. I can see you have some versatile items to mix and match.`,
      `I'm excited to help you style your ${userStyle} wardrobe! With ${wardrobe.length} items, we can create many different looks.`
    ];

    const randomSuggestion = suggestions[Math.floor(Math.random() * suggestions.length)];
    
    return {
      message: randomSuggestion + " Would you like me to suggest specific outfit combinations based on your style preferences?",
      confidence: 0.5,
      reasoning: 'Fallback response - AI service not configured'
    };
  }

  // Analyze user's style preferences from conversation
  async analyzeStylePreferences(
    conversationHistory: StylistMessage[]
  ): Promise<{
    detectedStyle: string;
    colorPreferences: string[];
    confidence: number;
  }> {
    if (!this.apiKey || conversationHistory.length === 0) {
      return {
        detectedStyle: 'casual',
        colorPreferences: ['neutral'],
        confidence: 0.3
      };
    }

    try {
      const conversationText = conversationHistory
        .map(msg => `${msg.role}: ${msg.content}`)
        .join('\n');

      const prompt = `Analyze this fashion conversation and extract the user's style preferences:

${conversationText}

Please identify:
1. Primary style aesthetic (minimalist, streetwear, old_money, vintage, casual, formal)
2. Color preferences mentioned
3. Confidence level (0-1)

Respond in JSON format:
{
  "style": "detected_style",
  "colors": ["color1", "color2"],
  "confidence": 0.8
}`;

      const response = await axios.post(
        `${this.endpoint}/v1beta/models/${this.model}:generateContent`,
        {
          contents: [{
            parts: [{
              text: prompt
            }]
          }],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 256,
            topP: 0.8,
            topK: 40
          }
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': this.apiKey
          },
          timeout: 15000
        }
      );

      const generatedText = response.data.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (generatedText) {
        try {
          const parsed = JSON.parse(generatedText);
          return {
            detectedStyle: parsed.style || 'casual',
            colorPreferences: parsed.colors || ['neutral'],
            confidence: parsed.confidence || 0.5
          };
        } catch (parseError) {
          console.error('Failed to parse style analysis:', parseError);
        }
      }
    } catch (error) {
      console.error('Style analysis error:', error);
    }

    return {
      detectedStyle: 'casual',
      colorPreferences: ['neutral'],
      confidence: 0.3
    };
  }

  // Generate quick style advice using Gemini
  async generateQuickAdvice(
    question: string,
    userStyle: string,
    preferences: string[]
  ): Promise<StylistResponse> {
    if (!this.apiKey) {
      return {
        message: `I'd be happy to help with your ${userStyle} style question! What specific advice are you looking for?`,
        confidence: 0.5,
        reasoning: 'Fallback response - AI service not configured'
      };
    }

    try {
      const prompt = `You are an expert fashion stylist providing quick, actionable advice.

USER QUESTION: "${question}"

USER CONTEXT:
- Style Preference: ${userStyle}
- Color Preferences: ${preferences.join(', ')}

TASK: Provide specific, actionable fashion advice that:
1. Directly answers their question
2. Considers their style preferences
3. Offers 2-3 practical tips
4. Is encouraging and helpful

Keep the response concise but comprehensive.`;

      const response = await axios.post(
        `${this.endpoint}/v1beta/models/${this.model}:generateContent`,
        {
          contents: [{
            parts: [{
              text: prompt
            }]
          }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 512,
            topP: 0.8,
            topK: 40
          }
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': this.apiKey
          },
          timeout: 20000
        }
      );

      const generatedText = response.data.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (!generatedText) {
        throw new Error('No quick advice generated');
      }

      return {
        message: generatedText,
        confidence: 0.8,
        reasoning: 'AI-generated quick style advice'
      };
    } catch (error) {
      console.error('Quick advice generation error:', error);
      return {
        message: `I'd be happy to help with your ${userStyle} style question! What specific advice are you looking for?`,
        confidence: 0.5,
        reasoning: 'Fallback response - AI service error'
      };
    }
  }

  // Generate trending style topics using Gemini
  async getTrendingTopics(): Promise<string[]> {
    if (!this.apiKey) {
      return [
        'Sustainable fashion trends',
        'Seasonal color palettes',
        'Capsule wardrobe essentials',
        'Accessorizing techniques',
        'Body type styling tips'
      ];
    }

    try {
      const prompt = `Generate 5 current fashion topics that would be helpful for a fashion advice chatbot.

Focus on:
- Current trends
- Timeless style advice
- Practical styling tips
- Seasonal considerations

Return only the topic names, one per line.`;

      const response = await axios.post(
        `${this.endpoint}/v1beta/models/${this.model}:generateContent`,
        {
          contents: [{
            parts: [{
              text: prompt
            }]
          }],
          generationConfig: {
            temperature: 0.8,
            maxOutputTokens: 256,
            topP: 0.9,
            topK: 40
          }
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': this.apiKey
          },
          timeout: 15000
        }
      );

      const generatedText = response.data.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (generatedText) {
        return generatedText.split('\n')
          .map((line: string) => line.trim())
          .filter((line: string) => line.length > 0)
          .slice(0, 5);
      }
    } catch (error) {
      console.error('Trending topics generation error:', error);
    }

    return [
      'Sustainable fashion trends',
      'Seasonal color palettes',
      'Capsule wardrobe essentials',
      'Accessorizing techniques',
      'Body type styling tips'
    ];
  }
} 