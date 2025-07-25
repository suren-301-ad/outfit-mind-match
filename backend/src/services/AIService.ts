import axios from 'axios';
import sharp from 'sharp';

export interface AIAnalysisResult {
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

export interface BackgroundRemovalResult {
  processed_image_url: string;
  success: boolean;
  processing_time: number;
}

export class AIService {
  private removeApiKey: string;
  private customVisionKey?: string;
  private customVisionEndpoint?: string;

  constructor() {
    this.removeApiKey = process.env.REMOVE_BG_API_KEY || '';
    this.customVisionKey = process.env.CUSTOM_VISION_API_KEY;
    this.customVisionEndpoint = process.env.CUSTOM_VISION_ENDPOINT;
  }

  // Remove background from clothing images
  async removeBackground(imageBuffer: Buffer): Promise<BackgroundRemovalResult> {
    const startTime = Date.now();

    try {
      if (!this.removeApiKey) {
        // Fallback: simple edge detection for MVP
        const processedBuffer = await this.simpleBackgroundRemoval(imageBuffer);
        return {
          processed_image_url: `data:image/png;base64,${processedBuffer.toString('base64')}`,
          success: true,
          processing_time: Date.now() - startTime
        };
      }

      const response = await axios.post(
        'https://api.remove.bg/v1.0/removebg',
        {
          image_file_b64: imageBuffer.toString('base64'),
          size: 'auto',
          type: 'product',
          format: 'png'
        },
        {
          headers: {
            'X-Api-Key': this.removeApiKey,
            'Content-Type': 'application/json'
          },
          responseType: 'arraybuffer'
        }
      );

      return {
        processed_image_url: `data:image/png;base64,${Buffer.from(response.data).toString('base64')}`,
        success: true,
        processing_time: Date.now() - startTime
      };
    } catch (error) {
      console.error('Background removal failed:', error);
      
      // Fallback to original image
      return {
        processed_image_url: `data:image/jpeg;base64,${imageBuffer.toString('base64')}`,
        success: false,
        processing_time: Date.now() - startTime
      };
    }
  }

  // Analyze clothing image for categorization and tagging
  async analyzeClothingImage(imageUrl: string): Promise<AIAnalysisResult> {
    const startTime = Date.now();

    try {
      if (this.customVisionKey && this.customVisionEndpoint) {
        return await this.customVisionAnalysis(imageUrl, startTime);
      } else {
        return await this.ruleBasedAnalysis(imageUrl, startTime);
      }
    } catch (error) {
      console.error('AI analysis failed:', error);
      return this.getFallbackAnalysis(startTime);
    }
  }

  // Custom Vision API analysis (if configured)
  private async customVisionAnalysis(imageUrl: string, startTime: number): Promise<AIAnalysisResult> {
    const response = await axios.post(
      `${this.customVisionEndpoint}/customvision/v3.0/Prediction/{projectId}/classify/iterations/{iterationId}/image`,
      { url: imageUrl },
      {
        headers: {
          'Prediction-Key': this.customVisionKey!,
          'Content-Type': 'application/json'
        }
      }
    );

    const predictions = response.data.predictions;
    const topPrediction = predictions[0];

    return {
      tags: {
        category: this.mapCategoryFromPrediction(topPrediction.tagName),
        colors: this.extractColorsFromImage(imageUrl),
        patterns: ['solid'], // Simplified for MVP
        materials: ['unknown'],
        style_tags: [this.mapStyleFromPrediction(topPrediction.tagName)],
        season_suitability: ['spring', 'summer', 'fall', 'winter'],
        formality_level: this.mapFormalityFromPrediction(topPrediction.tagName),
        care_suggestions: this.getDefaultCareInstructions()
      },
      confidence: topPrediction.probability,
      processing_time: Date.now() - startTime
    };
  }

  // Rule-based analysis for MVP (when no AI service configured)
  private async ruleBasedAnalysis(imageUrl: string, startTime: number): Promise<AIAnalysisResult> {
    // Simplified rule-based analysis
    // In production, this would use image processing libraries or ML models
    
    const colors = await this.extractColorsFromImage(imageUrl);
    const mockAnalysis = this.generateMockAnalysis(colors);

    return {
      tags: mockAnalysis,
      confidence: 0.75, // Mock confidence
      processing_time: Date.now() - startTime
    };
  }

     // Extract dominant colors from image
  private extractColorsFromImage(imageUrl: string): string[] {
    try {
      // For MVP, return common fashion colors
      // In production, this would analyze the actual image
      const commonColors = [
        'black', 'white', 'navy', 'gray', 'brown', 'beige', 'red', 'blue',
        'green', 'pink', 'purple', 'yellow', 'orange', 'khaki', 'denim'
      ];

      // Return 1-3 random colors for MVP
      const selectedColors = commonColors
        .sort(() => Math.random() - 0.5)
        .slice(0, Math.floor(Math.random() * 3) + 1);

      return selectedColors;
    } catch (error) {
      return ['unknown'];
    }
  }

  // Generate mock analysis for MVP
  private generateMockAnalysis(colors: string[]): AIAnalysisResult['tags'] {
    const categories = ['tops', 'bottoms', 'dresses', 'outerwear', 'shoes', 'accessories'];
    const styleTagsOptions = [
      ['casual', 'everyday'],
      ['formal', 'business'],
      ['athletic', 'sporty'],
      ['vintage', 'retro'],
      ['minimalist', 'modern'],
      ['streetwear', 'urban']
    ];

    const randomCategory = categories[Math.floor(Math.random() * categories.length)];
    const randomStyleTags = styleTagsOptions[Math.floor(Math.random() * styleTagsOptions.length)];

    return {
      category: randomCategory,
      colors,
      patterns: ['solid'],
      materials: ['cotton'],
      style_tags: randomStyleTags,
      season_suitability: ['spring', 'summer', 'fall', 'winter'],
      formality_level: randomStyleTags.includes('formal') ? 'formal' : 'casual',
      care_suggestions: this.getDefaultCareInstructions()
    };
  }

  // Simple background removal using edge detection (fallback)
  private async simpleBackgroundRemoval(imageBuffer: Buffer): Promise<Buffer> {
    try {
      // Basic image processing - just resize and optimize for MVP
      return await sharp(imageBuffer)
        .resize(800, 800, { 
          fit: 'inside',
          withoutEnlargement: true,
          background: { r: 255, g: 255, b: 255, alpha: 0 }
        })
        .png()
        .toBuffer();
    } catch (error) {
      // Return original buffer if processing fails
      return imageBuffer;
    }
  }

  // Helper methods for mapping predictions
  private mapCategoryFromPrediction(tagName: string): string {
    const categoryMap: { [key: string]: string } = {
      'shirt': 'tops',
      'blouse': 'tops',
      't-shirt': 'tops',
      'pants': 'bottoms',
      'jeans': 'bottoms',
      'skirt': 'bottoms',
      'dress': 'dresses',
      'jacket': 'outerwear',
      'coat': 'outerwear',
      'shoes': 'shoes',
      'sneakers': 'shoes',
      'boots': 'shoes',
      'accessory': 'accessories'
    };

    return categoryMap[tagName.toLowerCase()] || 'tops';
  }

  private mapStyleFromPrediction(tagName: string): string {
    const styleMap: { [key: string]: string } = {
      'casual': 'casual',
      'formal': 'formal',
      'business': 'business_casual',
      'sport': 'athletic',
      'vintage': 'vintage',
      'modern': 'minimalist'
    };

    return styleMap[tagName.toLowerCase()] || 'casual';
  }

  private mapFormalityFromPrediction(tagName: string): 'casual' | 'business_casual' | 'formal' | 'athletic' {
    if (tagName.toLowerCase().includes('formal') || tagName.toLowerCase().includes('suit')) {
      return 'formal';
    }
    if (tagName.toLowerCase().includes('business')) {
      return 'business_casual';
    }
    if (tagName.toLowerCase().includes('sport') || tagName.toLowerCase().includes('athletic')) {
      return 'athletic';
    }
    return 'casual';
  }

  private getDefaultCareInstructions(): string[] {
    return [
      'Machine wash cold',
      'Tumble dry low',
      'Iron on medium heat',
      'Do not bleach'
    ];
  }

  private getFallbackAnalysis(startTime: number): AIAnalysisResult {
    return {
      tags: {
        category: 'tops',
        colors: ['unknown'],
        patterns: ['solid'],
        materials: ['unknown'],
        style_tags: ['casual'],
        season_suitability: ['spring', 'summer', 'fall', 'winter'],
        formality_level: 'casual',
        care_suggestions: this.getDefaultCareInstructions()
      },
      confidence: 0.5,
      processing_time: Date.now() - startTime
    };
  }

  // Generate outfit suggestions using AI
  async generateOutfitSuggestions(
    clothingItems: any[],
    weatherData: any,
    userPreferences: any,
    occasion: string = 'daily'
  ): Promise<any[]> {
    try {
      // For MVP, use rule-based outfit generation
      return this.ruleBasedOutfitGeneration(clothingItems, weatherData, userPreferences, occasion);
    } catch (error) {
      console.error('Outfit generation failed:', error);
      return [];
    }
  }

  private ruleBasedOutfitGeneration(
    clothingItems: any[],
    weatherData: any,
    userPreferences: any,
    occasion: string
  ): any[] {
    const outfits = [];
    const temperature = weatherData.main?.temp || 20;
    const condition = weatherData.weather?.[0]?.main || 'Clear';

    // Filter items by weather appropriateness
    const weatherAppropriate = clothingItems.filter(item => {
      if (temperature < 10 && !item.weather_conditions.includes('snowy')) return false;
      if (temperature > 25 && item.category === 'outerwear') return false;
      if (condition === 'Rain' && !item.weather_conditions.includes('rainy')) return false;
      return true;
    });

    // Basic outfit combination logic
    const tops = weatherAppropriate.filter(item => item.category === 'tops');
    const bottoms = weatherAppropriate.filter(item => item.category === 'bottoms');
    const shoes = weatherAppropriate.filter(item => item.category === 'shoes');
    const outerwear = weatherAppropriate.filter(item => item.category === 'outerwear');

         // Generate up to 3 outfit suggestions
    for (let i = 0; i < Math.min(3, tops.length); i++) {
      const outfit = {
        items: [] as any[],
        confidence: 0.8,
        styling_tips: [] as string[],
        weather_reasoning: this.generateWeatherReasoning(temperature, condition),
        style_reasoning: 'Based on your style preferences and available items'
      };

      // Add top
      if (tops[i]) outfit.items.push(tops[i]);

      // Add bottom
      const compatibleBottoms = bottoms.filter(bottom => 
        this.colorsMatch(tops[i]?.primary_color, bottom.primary_color)
      );
      if (compatibleBottoms.length > 0) {
        outfit.items.push(compatibleBottoms[0]);
      }

      // Add shoes
      if (shoes.length > 0) {
        outfit.items.push(shoes[0]);
      }

      // Add outerwear if needed
      if (temperature < 15 && outerwear.length > 0) {
        outfit.items.push(outerwear[0]);
      }

      if (outfit.items.length >= 2) {
        outfits.push(outfit);
      }
    }

    return outfits;
  }

  private colorsMatch(color1: string, color2: string): boolean {
    // Simple color matching logic for MVP
    const neutrals = ['black', 'white', 'gray', 'beige', 'navy', 'brown'];
    
    if (neutrals.includes(color1) || neutrals.includes(color2)) return true;
    if (color1 === color2) return true;
    
    // Add more sophisticated color matching in production
    return Math.random() > 0.5; // Random for MVP
  }

  private generateWeatherReasoning(temperature: number, condition: string): string {
    if (temperature < 10) {
      return `It's cold (${temperature}°C), so layering with warm outerwear is recommended.`;
    } else if (temperature > 25) {
      return `It's warm (${temperature}°C), perfect for lighter fabrics and breathable materials.`;
    } else if (condition === 'Rain') {
      return 'Rain is expected, consider waterproof or quick-dry materials.';
    } else {
      return `Comfortable temperature (${temperature}°C) allows for versatile outfit choices.`;
    }
  }
} 