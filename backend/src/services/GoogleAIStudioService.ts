import axios from 'axios';

export interface VisionAnalysisResult {
  tags: {
    category?: string;
    subcategory?: string;
    colors: string[];
    patterns: string[];
    materials: string[];
    style_tags: string[];
    season_suitability: string[];
    formality_level: 'casual' | 'business_casual' | 'formal' | 'athletic';
    care_suggestions: string[];
  };
  confidence: number;
  processing_time: number;
}

export interface TextGenerationResult {
  content: string;
  confidence: number;
  processing_time: number;
  suggestions?: string[];
}

export class GoogleAIStudioService {
  private apiKey: string;
  private endpoint: string;
  private visionModel: string;
  private textModel: string;

  constructor() {
    this.apiKey = process.env.GOOGLE_AI_STUDIO_API_KEY || '';
    this.endpoint = process.env.GOOGLE_AI_STUDIO_ENDPOINT || 'https://generativelanguage.googleapis.com';
    this.visionModel = process.env.VISION_MODEL_NAME || 'gemini-1.5-flash';
    this.textModel = process.env.TEXT_MODEL_NAME || 'gemini-1.5-pro';
    
    if (!this.apiKey) {
      console.warn('⚠️ Google AI Studio API key not configured. AI features will be limited.');
    } else {
      console.log('✅ Google AI Studio configured');
      console.log(`   Vision Model: ${this.visionModel}`);
      console.log(`   Text Model: ${this.textModel}`);
    }
  }

  /**
   * Analyze clothing image using vision model
   */
  async analyzeClothingImage(imageBase64: string): Promise<VisionAnalysisResult> {
    const startTime = Date.now();

    if (!this.apiKey) {
      return this.getFallbackVisionAnalysis(startTime);
    }

    try {
      const prompt = `Analyze this clothing image and provide detailed fashion analysis.

Please identify and categorize:
1. Item category (tops, bottoms, dresses, outerwear, shoes, accessories)
2. Subcategory (t-shirt, jeans, dress, jacket, sneakers, etc.)
3. Primary and secondary colors
4. Patterns (solid, striped, floral, geometric, etc.)
5. Materials (cotton, silk, denim, leather, etc.)
6. Style tags (casual, formal, vintage, modern, streetwear, etc.)
7. Season suitability (spring, summer, fall, winter)
8. Formality level (casual, business_casual, formal, athletic)
9. Care suggestions (washing, drying, ironing instructions)

Respond in JSON format:
{
  "category": "item_category",
  "subcategory": "specific_type",
  "colors": ["primary_color", "secondary_color"],
  "patterns": ["pattern_type"],
  "materials": ["material_type"],
  "style_tags": ["style1", "style2"],
  "season_suitability": ["season1", "season2"],
  "formality_level": "formality",
  "care_suggestions": ["care_tip1", "care_tip2"]
}`;

      const response = await axios.post(
        `${this.endpoint}/v1beta/models/${this.visionModel}:generateContent`,
        {
          contents: [{
            parts: [
              {
                text: prompt
              },
              {
                inlineData: {
                  mimeType: 'image/jpeg',
                  data: imageBase64
                }
              }
            ]
          }],
          generationConfig: {
            temperature: 0.4,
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
          timeout: 15000
        }
      );

      const generatedText = response.data.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (!generatedText) {
        throw new Error('No vision analysis generated');
      }

      // Try to parse JSON response
      try {
        const parsed = JSON.parse(generatedText);
        return {
          tags: {
            category: parsed.category,
            subcategory: parsed.subcategory,
            colors: parsed.colors || [],
            patterns: parsed.patterns || [],
            materials: parsed.materials || [],
            style_tags: parsed.style_tags || [],
            season_suitability: parsed.season_suitability || [],
            formality_level: parsed.formality_level || 'casual',
            care_suggestions: parsed.care_suggestions || []
          },
          confidence: 0.85,
          processing_time: Date.now() - startTime
        };
      } catch (parseError) {
        // If JSON parsing fails, extract information from text
        return this.parseVisionAnalysisFromText(generatedText, startTime);
      }

    } catch (error) {
      console.error('Vision analysis error:', error);
      return this.getFallbackVisionAnalysis(startTime);
    }
  }

  /**
   * Generate styling advice using text model
   */
  async generateStylingAdvice(
    userMessage: string,
    context?: {
      userStyle?: string;
      preferences?: string[];
      wardrobe?: any[];
      weather?: any;
    }
  ): Promise<TextGenerationResult> {
    const startTime = Date.now();

    if (!this.apiKey) {
      return this.getFallbackTextResponse(userMessage, startTime);
    }

    try {
      const prompt = this.buildStylingPrompt(userMessage, context);
      
      const response = await axios.post(
        `${this.endpoint}/v1beta/models/${this.textModel}:generateContent`,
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
        throw new Error('No styling advice generated');
      }

      return {
        content: generatedText,
        confidence: 0.8,
        processing_time: Date.now() - startTime,
        suggestions: this.generateQuickSuggestions(userMessage)
      };

    } catch (error) {
      console.error('Styling advice generation error:', error);
      return this.getFallbackTextResponse(userMessage, startTime);
    }
  }

  /**
   * Generate outfit suggestions using text model
   */
  async generateOutfitSuggestions(
    context: {
      userStyle: string;
      preferences: string[];
      wardrobe: any[];
      weather?: any;
      occasion?: string;
    }
  ): Promise<TextGenerationResult> {
    const startTime = Date.now();

    if (!this.apiKey) {
      return this.getFallbackOutfitResponse(context, startTime);
    }

    try {
      const prompt = `You are an expert fashion stylist creating personalized outfit suggestions.

USER PROFILE:
- Style Preference: ${context.userStyle}
- Color Preferences: ${context.preferences.join(', ')}
- Occasion: ${context.occasion || 'casual daily'}
- Weather: ${context.weather ? `${context.weather.temperature}°C, ${context.weather.condition}, ${context.weather.humidity}% humidity` : 'unknown'}

WARDROBE ANALYSIS:
${this.buildWardrobeSummary(context.wardrobe)}

TASK: Create 3 complete outfit suggestions that are:
1. Perfectly matched to their ${context.userStyle} style
2. Appropriate for ${context.occasion || 'casual daily'} occasion
3. Weather-appropriate (${context.weather ? `${context.weather.temperature}°C, ${context.weather.condition}` : 'any weather'})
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
        `${this.endpoint}/v1beta/models/${this.textModel}:generateContent`,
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
        content: generatedText,
        confidence: 0.8,
        processing_time: Date.now() - startTime
      };

    } catch (error) {
      console.error('Outfit suggestion generation error:', error);
      return this.getFallbackOutfitResponse(context, startTime);
    }
  }

  /**
   * Build styling prompt with context
   */
  private buildStylingPrompt(
    userMessage: string,
    context?: {
      userStyle?: string;
      preferences?: string[];
      wardrobe?: any[];
      weather?: any;
    }
  ): string {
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
    if (context?.userStyle) {
      prompt += `\n\nUser's style preference: ${context.userStyle}`;
    }
    
    if (context?.preferences && context.preferences.length > 0) {
      prompt += `\n\nUser's color preferences: ${context.preferences.join(', ')}`;
    }

    if (context?.weather) {
      prompt += `\n\nCurrent weather context: ${JSON.stringify(context.weather)}`;
    }

    if (context?.wardrobe && context.wardrobe.length > 0) {
      prompt += `\n\nUser's wardrobe summary: ${this.buildWardrobeSummary(context.wardrobe)}`;
    }

    prompt += `\n\nUser Question: "${userMessage}"`;

    return prompt;
  }

  /**
   * Build wardrobe summary
   */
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

  /**
   * Parse vision analysis from text response
   */
  private parseVisionAnalysisFromText(text: string, startTime: number): VisionAnalysisResult {
    // Extract information from text response
    const colors = this.extractColorsFromText(text);
    const category = this.extractCategoryFromText(text);
    const styleTags = this.extractStyleTagsFromText(text);

    return {
      tags: {
        category: category || 'tops',
        colors: colors.length > 0 ? colors : ['unknown'],
        patterns: ['solid'],
        materials: ['cotton'],
        style_tags: styleTags.length > 0 ? styleTags : ['casual'],
        season_suitability: ['spring', 'summer', 'fall', 'winter'],
        formality_level: 'casual',
        care_suggestions: this.getDefaultCareInstructions()
      },
      confidence: 0.6,
      processing_time: Date.now() - startTime
    };
  }

  /**
   * Extract colors from text
   */
  private extractColorsFromText(text: string): string[] {
    const colorKeywords = [
      'black', 'white', 'navy', 'blue', 'red', 'green', 'yellow', 'pink', 'purple',
      'orange', 'brown', 'gray', 'grey', 'beige', 'cream', 'khaki', 'denim'
    ];
    
    const foundColors = colorKeywords.filter(color => 
      text.toLowerCase().includes(color)
    );
    
    return foundColors.length > 0 ? foundColors : ['unknown'];
  }

  /**
   * Extract category from text
   */
  private extractCategoryFromText(text: string): string {
    const categories = ['tops', 'bottoms', 'dresses', 'outerwear', 'shoes', 'accessories'];
    const textLower = text.toLowerCase();
    
    for (const category of categories) {
      if (textLower.includes(category)) {
        return category;
      }
    }
    
    return 'tops'; // Default
  }

  /**
   * Extract style tags from text
   */
  private extractStyleTagsFromText(text: string): string[] {
    const styleKeywords = [
      'casual', 'formal', 'vintage', 'modern', 'streetwear', 'minimalist',
      'elegant', 'sporty', 'bohemian', 'classic', 'trendy', 'sophisticated'
    ];
    
    const foundStyles = styleKeywords.filter(style => 
      text.toLowerCase().includes(style)
    );
    
    return foundStyles.length > 0 ? foundStyles : ['casual'];
  }

  /**
   * Generate quick suggestions based on user message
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
   * Get default care instructions
   */
  private getDefaultCareInstructions(): string[] {
    return [
      'Machine wash cold',
      'Tumble dry low',
      'Iron on medium heat',
      'Do not bleach'
    ];
  }

  /**
   * Fallback vision analysis
   */
  private getFallbackVisionAnalysis(startTime: number): VisionAnalysisResult {
    return {
      tags: {
        category: 'tops',
        colors: ['unknown'],
        patterns: ['solid'],
        materials: ['cotton'],
        style_tags: ['casual'],
        season_suitability: ['spring', 'summer', 'fall', 'winter'],
        formality_level: 'casual',
        care_suggestions: this.getDefaultCareInstructions()
      },
      confidence: 0.5,
      processing_time: Date.now() - startTime
    };
  }

  /**
   * Fallback text response
   */
  private getFallbackTextResponse(userMessage: string, startTime: number): TextGenerationResult {
    const message = userMessage.toLowerCase();
    
    let fallbackContent = "I'd be happy to help with your fashion question! What specific style advice are you looking for?";
    
    if (message.includes('interview') || message.includes('job')) {
      fallbackContent = "For job interviews, I recommend a classic business professional look with a well-fitted blazer, conservative colors like navy or black, and closed-toe shoes. It's better to be slightly overdressed than underdressed!";
    } else if (message.includes('date') || message.includes('romantic')) {
      fallbackContent = "For date night, consider the venue and your personal style. A midi dress with heels works for most occasions, or try dark jeans with a silk blouse and statement jewelry. Choose colors that complement your skin tone!";
    } else if (message.includes('color') || message.includes('navy')) {
      fallbackContent = "Navy blue is incredibly versatile! It pairs beautifully with white, cream, blush pink, gold, camel, and even bright colors like coral or yellow. For a sophisticated look, try navy with nude tones.";
    }
    
    return {
      content: fallbackContent,
      confidence: 0.5,
      processing_time: Date.now() - startTime,
      suggestions: this.generateQuickSuggestions(userMessage)
    };
  }

  /**
   * Fallback outfit response
   */
  private getFallbackOutfitResponse(
    context: {
      userStyle: string;
      preferences: string[];
      wardrobe: any[];
      weather?: any;
      occasion?: string;
    },
    startTime: number
  ): TextGenerationResult {
    const { userStyle, wardrobe } = context;
    
    const suggestions = [
      `I'd love to help you create some ${userStyle} outfits! You have ${wardrobe.length} items in your wardrobe to work with.`,
      `Let's put together some great ${userStyle} looks using your wardrobe pieces. I can see you have some versatile items to mix and match.`,
      `I'm excited to help you style your ${userStyle} wardrobe! With ${wardrobe.length} items, we can create many different looks.`
    ];

    const randomSuggestion = suggestions[Math.floor(Math.random() * suggestions.length)];
    
    return {
      content: randomSuggestion + " Would you like me to suggest specific outfit combinations based on your style preferences?",
      confidence: 0.5,
      processing_time: Date.now() - startTime
    };
  }
} 