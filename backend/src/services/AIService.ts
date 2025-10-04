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
    private customApiEndpoint: string;

    constructor() {
      this.customApiEndpoint = process.env.CUSTOM_BG_REMOVAL_API || 'http://localhost:8000';
    }

    // Remove background from clothing images using your custom API
    async removeBackground(imageBuffer: Buffer): Promise<BackgroundRemovalResult> {
      const startTime = Date.now();

      try {
        console.log('Starting background removal with custom API...');
        console.log('API Endpoint:', this.customApiEndpoint);

        // Try the custom API first, but with a shorter timeout
        try {
          const FormData = require('form-data');
          const formData = new FormData();
          formData.append('file', imageBuffer, {
            filename: 'clothing.jpg',
            contentType: 'image/jpeg'
          });

          console.log('Calling custom background removal API...');
          const response = await axios.post(
            `${this.customApiEndpoint}/remove-background`,
            formData,
            {
              headers: {
                ...formData.getHeaders()
              },
              timeout: 10000 // Shorter timeout
            }
          );

          console.log('API Response Status:', response.status);
          console.log('API Response Data:', response.data);

          // Handle your custom API response format
          if (response.data && response.data.success) {
            console.log('Background removal successful');
            return {
              processed_image_url: response.data.processed_image_url || `data:image/png;base64,${response.data.image}`,
              success: true,
              processing_time: Date.now() - startTime
            };
          }

          // If the API doesn't return success flag, try to extract image data
          if (response.data && response.data.image) {
            console.log('Background removal successful (no success flag)');
            return {
              processed_image_url: `data:image/png;base64,${response.data.image}`,
              success: true,
              processing_time: Date.now() - startTime
            };
          }
        } catch (apiError) {
          console.log('Custom API failed, using fallback processing:', apiError instanceof Error ? apiError.message : 'Unknown error');
        }

        // Always fallback to simple processing
        console.log('Using fallback background removal...');
        const processedBuffer = await this.simpleBackgroundRemoval(imageBuffer);
        return {
          processed_image_url: `data:image/png;base64,${processedBuffer.toString('base64')}`,
          success: true,
          processing_time: Date.now() - startTime
        };

      } catch (error) {
        console.error('All background removal methods failed:', error);
        console.error('Error details:', {
          message: error instanceof Error ? error.message : 'Unknown error',
          stack: error instanceof Error ? error.stack : undefined
        });
        
        // Final fallback - return original image
        return {
          processed_image_url: `data:image/jpeg;base64,${imageBuffer.toString('base64')}`,
          success: false,
          processing_time: Date.now() - startTime
        };
      }
    }

    // Analyze clothing image for categorization and tagging (using rule-based for now)
    async analyzeClothingImage(imageUrl: string): Promise<AIAnalysisResult> {
      const startTime = Date.now();

      try {
        // For now, use rule-based analysis since your API is focused on background removal
        return await this.ruleBasedAnalysis(imageUrl, startTime);
      } catch (error) {
        console.error('AI analysis failed:', error);
        return this.getFallbackAnalysis(startTime);
      }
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

    // Enhanced background removal using image processing techniques
    private async simpleBackgroundRemoval(imageBuffer: Buffer): Promise<Buffer> {
      try {
        // Get image metadata
        const metadata = await sharp(imageBuffer).metadata();
        
        // Resize image for processing
        const resizedBuffer = await sharp(imageBuffer)
          .resize(800, 800, { 
            fit: 'inside',
            withoutEnlargement: true
          })
          .toBuffer();

        // Apply background removal using color-based masking
        // This creates a simple mask based on color differences
        const result = await this.createColorBasedMask(resizedBuffer);

        return result;
      } catch (error) {
        console.error('Simple background removal failed:', error);
        // Return original buffer if processing fails
        return imageBuffer;
      }
    }

    // Create a color-based mask for background removal
    private async createColorBasedMask(imageBuffer: Buffer): Promise<Buffer> {
      try {
        // Convert to grayscale for edge detection
        const grayscale = await sharp(imageBuffer)
          .grayscale()
          .toBuffer();

        // Apply edge detection
        const edges = await sharp(grayscale)
          .convolve({
            width: 3,
            height: 3,
            kernel: [
              -1, -1, -1,
              -1,  8, -1,
              -1, -1, -1
            ]
          })
          .toBuffer();

        // Create a mask based on the edges
        const mask = await sharp(edges)
          .threshold(50) // Convert to binary mask
          .png()
          .toBuffer();

        // Apply the mask to the original image
        const result = await sharp(imageBuffer)
          .composite([{
            input: mask,
            blend: 'dest-in'
          }])
          .png()
          .toBuffer();

        return result;
      } catch (error) {
        console.error('Color-based masking failed:', error);
        // Fallback to simple processing
        return await sharp(imageBuffer)
          .resize(800, 800, {
            fit: 'inside',
            withoutEnlargement: true,
            background: { r: 255, g: 255, b: 255, alpha: 0 }
          })
          .png()
          .toBuffer();
      }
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