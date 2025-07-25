import { query, withTransaction } from '../database/connection';
import { WeatherService } from '../services/WeatherService';
import { AIService } from '../services/AIService';
import { 
  ValidationError, 
  NotFoundError,
  throwIf,
  throwNotFound 
} from '../middleware/errorHandler';

export interface DailySuggestion {
  id: string;
  user_id: string;
  date: Date;
  occasion: string;
  weather_data: any;
  location_data: any;
  primary_outfit: any;
  alternative_outfits: any[];
  styling_tips: string[];
  color_reasoning: string;
  weather_reasoning: string;
  style_reasoning: string;
  user_rating?: number;
  user_feedback?: string;
  was_worn: boolean;
  was_liked: boolean;
  confidence_score: number;
  created_at: Date;
}

export class SuggestionsController {
  private weatherService = new WeatherService();
  private aiService = new AIService();

  // Get daily suggestions for a user
  async getDailySuggestions(userId: string, date?: string): Promise<{ success: boolean; suggestions: DailySuggestion[] }> {
    const targetDate = date ? new Date(date) : new Date();
    const dateStr = targetDate.toISOString().split('T')[0];

    // Check if suggestions already exist for this date
    const existingResult = await query(
      'SELECT * FROM daily_suggestions WHERE user_id = $1 AND date = $2 ORDER BY created_at DESC',
      [userId, dateStr]
    );

    if (existingResult.rows.length > 0) {
      return {
        success: true,
        suggestions: existingResult.rows
      };
    }

    // Generate new suggestions
    const suggestions = await this.generateDailySuggestions(userId, targetDate);
    
    return {
      success: true,
      suggestions
    };
  }

  // Generate new daily suggestions
  async generateDailySuggestions(userId: string, date: Date): Promise<DailySuggestion[]> {
    return withTransaction(async (client) => {
      // Get user preferences
      const userResult = await client.query(
        `SELECT style_aesthetic, preferred_colors, avoid_colors, 
                comfort_level, formality_preference, weather_sensitivity
         FROM users WHERE id = $1`,
        [userId]
      );

      throwIf(userResult.rows.length === 0, 'User not found', 404, 'USER_NOT_FOUND');
      const userPreferences = userResult.rows[0];

      // Get user's wardrobe items
      const wardrobeResult = await client.query(
        `SELECT * FROM clothing_items 
         WHERE user_id = $1 AND is_archived = false
         ORDER BY last_worn ASC NULLS FIRST, wear_count ASC`,
        [userId]
      );

      const clothingItems = wardrobeResult.rows;
      throwIf(clothingItems.length < 2, 'Need at least 2 clothing items to generate suggestions', 400, 'INSUFFICIENT_WARDROBE');

      // Try to get weather data (fallback to default if location not available)
      let weatherData = null;
      let locationData = null;
      
      try {
        // For MVP, we'll use a default location or get from user's last known location
        const defaultWeather = await this.weatherService.getCurrentWeatherByCity('San Francisco');
        weatherData = defaultWeather.current;
        locationData = defaultWeather.location;
      } catch (error) {
        console.log('Using fallback weather data');
        weatherData = { temperature: 20, condition: 'Clear', humidity: 50 };
        locationData = { city: 'Unknown', country: 'Unknown' };
      }

      // Generate outfit suggestions using AI
      const outfitSuggestions = await this.aiService.generateOutfitSuggestions(
        clothingItems,
        weatherData,
        userPreferences,
        'daily'
      );

      if (outfitSuggestions.length === 0) {
        // Fallback: create basic suggestion
        outfitSuggestions.push(await this.createFallbackSuggestion(clothingItems, weatherData, userPreferences));
      }

      // Save suggestions to database
      const savedSuggestions = [];
      const dateStr = date.toISOString().split('T')[0];

      for (let i = 0; i < Math.min(outfitSuggestions.length, 3); i++) {
        const suggestion = outfitSuggestions[i];
        
        const result = await client.query(
          `INSERT INTO daily_suggestions (
            user_id, date, occasion, weather_data, location_data,
            primary_outfit, alternative_outfits, styling_tips,
            color_reasoning, weather_reasoning, style_reasoning,
            confidence_score
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
          RETURNING *`,
          [
            userId,
            dateStr,
            'daily',
            JSON.stringify(weatherData),
            JSON.stringify(locationData),
            JSON.stringify(suggestion.items),
            JSON.stringify([]),
            suggestion.styling_tips || [],
            this.generateColorReasoning(suggestion.items),
            suggestion.weather_reasoning || 'Weather-appropriate selection',
            this.generateStyleReasoning(suggestion.items, userPreferences),
            suggestion.confidence || 0.8
          ]
        );

        savedSuggestions.push(result.rows[0]);
      }

      return savedSuggestions;
    });
  }

  // Create fallback suggestion when AI fails
  private async createFallbackSuggestion(clothingItems: any[], weatherData: any, userPreferences: any): Promise<any> {
    // Simple rule-based fallback
    const tops = clothingItems.filter(item => item.category === 'tops');
    const bottoms = clothingItems.filter(item => item.category === 'bottoms');
    const shoes = clothingItems.filter(item => item.category === 'shoes');

    const items = [];
    
    if (tops.length > 0) items.push(tops[0]);
    if (bottoms.length > 0) items.push(bottoms[0]);
    if (shoes.length > 0) items.push(shoes[0]);

    // Add outerwear if cold
    if (weatherData.temperature < 15) {
      const outerwear = clothingItems.filter(item => item.category === 'outerwear');
      if (outerwear.length > 0) items.push(outerwear[0]);
    }

    return {
      items,
      confidence: 0.6,
      styling_tips: ['Mix and match your favorite pieces', 'Consider the weather conditions'],
      weather_reasoning: `Weather conditions suggest ${weatherData.temperature < 15 ? 'layering' : 'lighter clothing'}`
    };
  }

  // Generate color reasoning
  private generateColorReasoning(items: any[]): string {
    if (!items || items.length === 0) return 'No color coordination available';

    const colors = items.map(item => item.primary_color).filter(Boolean);
    const uniqueColors = [...new Set(colors)];

    if (uniqueColors.length === 1) {
      return `Monochromatic ${uniqueColors[0]} creates a cohesive, elegant look`;
    } else if (uniqueColors.length === 2) {
      return `${uniqueColors.join(' and ')} complement each other well`;
    } else {
      return `Balanced color palette with ${uniqueColors.join(', ')} creates visual interest`;
    }
  }

  // Generate style reasoning
  private generateStyleReasoning(items: any[], userPreferences: any): string {
    if (!items || items.length === 0) return 'Style selection based on wardrobe availability';

    const styleAesthetic = userPreferences.style_aesthetic || 'casual';
    const formalityLevel = userPreferences.formality_preference || 'balanced';

    return `Selected to match your ${styleAesthetic} aesthetic with ${formalityLevel} formality level`;
  }

  // Rate a suggestion
  async rateSuggestion(
    userId: string, 
    suggestionId: string, 
    rating: number, 
    feedback?: string
  ): Promise<{ success: boolean; message: string }> {
    throwIf(rating < 1 || rating > 5, 'Rating must be between 1 and 5', 400, 'INVALID_RATING');

    const result = await query(
      `UPDATE daily_suggestions 
       SET user_rating = $1, user_feedback = $2, updated_at = NOW()
       WHERE id = $3 AND user_id = $4
       RETURNING id`,
      [rating, feedback, suggestionId, userId]
    );

    throwIf(result.rows.length === 0, 'Suggestion not found', 404, 'SUGGESTION_NOT_FOUND');

    return {
      success: true,
      message: 'Rating saved successfully'
    };
  }

  // Mark suggestion as worn
  async markAsWorn(userId: string, suggestionId: string): Promise<{ success: boolean; message: string }> {
    return withTransaction(async (client) => {
      // Get the suggestion
      const suggestionResult = await client.query(
        'SELECT primary_outfit FROM daily_suggestions WHERE id = $1 AND user_id = $2',
        [suggestionId, userId]
      );

      throwIf(suggestionResult.rows.length === 0, 'Suggestion not found', 404, 'SUGGESTION_NOT_FOUND');

      const primaryOutfit = suggestionResult.rows[0].primary_outfit;
      const itemIds = primaryOutfit.map((item: any) => item.id).filter(Boolean);

      // Update suggestion as worn
      await client.query(
        'UPDATE daily_suggestions SET was_worn = true, updated_at = NOW() WHERE id = $1',
        [suggestionId]
      );

      // Update wear counts for involved items
      if (itemIds.length > 0) {
        await client.query(
          `UPDATE clothing_items 
           SET wear_count = wear_count + 1, last_worn = CURRENT_DATE, updated_at = NOW()
           WHERE id = ANY($1)`,
          [itemIds]
        );

        // Log the outfit wear
        await client.query(
          `INSERT INTO outfit_logs (
            user_id, clothing_item_ids, occasion, date_worn
          ) VALUES ($1, $2, 'daily', CURRENT_DATE)`,
          [userId, itemIds]
        );
      }

      return {
        success: true,
        message: 'Marked as worn successfully'
      };
    });
  }

  // Mark suggestion as liked
  async markAsLiked(userId: string, suggestionId: string, liked: boolean): Promise<{ success: boolean; message: string }> {
    const result = await query(
      `UPDATE daily_suggestions 
       SET was_liked = $1, updated_at = NOW()
       WHERE id = $2 AND user_id = $3
       RETURNING id`,
      [liked, suggestionId, userId]
    );

    throwIf(result.rows.length === 0, 'Suggestion not found', 404, 'SUGGESTION_NOT_FOUND');

    return {
      success: true,
      message: liked ? 'Marked as liked' : 'Removed like'
    };
  }

  // Get suggestion by ID
  async getSuggestionById(userId: string, suggestionId: string): Promise<{ success: boolean; suggestion: DailySuggestion }> {
    const result = await query(
      'SELECT * FROM daily_suggestions WHERE id = $1 AND user_id = $2',
      [suggestionId, userId]
    );

    throwNotFound('Suggestion not found');

    return {
      success: true,
      suggestion: result.rows[0]
    };
  }

  // Get suggestions history
  async getSuggestionsHistory(
    userId: string, 
    options: { limit?: number; offset?: number; date_from?: string; date_to?: string } = {}
  ): Promise<{ success: boolean; suggestions: DailySuggestion[]; total: number; pagination: any }> {
    const { limit = 20, offset = 0, date_from, date_to } = options;

    let whereConditions = ['user_id = $1'];
    let params: any[] = [userId];
    let paramCount = 2;

    if (date_from) {
      whereConditions.push(`date >= $${paramCount++}`);
      params.push(date_from);
    }

    if (date_to) {
      whereConditions.push(`date <= $${paramCount++}`);
      params.push(date_to);
    }

    const whereClause = whereConditions.join(' AND ');

    // Get total count
    const countResult = await query(
      `SELECT COUNT(*) FROM daily_suggestions WHERE ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    // Get suggestions
    const suggestionsResult = await query(
      `SELECT * FROM daily_suggestions 
       WHERE ${whereClause}
       ORDER BY date DESC, created_at DESC
       LIMIT $${paramCount++} OFFSET $${paramCount++}`,
      [...params, limit, offset]
    );

    return {
      success: true,
      suggestions: suggestionsResult.rows,
      total,
      pagination: {
        limit,
        offset,
        total,
        pages: Math.ceil(total / limit),
        current_page: Math.floor(offset / limit) + 1
      }
    };
  }

  // Get suggestion statistics
  async getSuggestionStats(userId: string): Promise<{ success: boolean; stats: any }> {
    const result = await query(
      `SELECT 
         COUNT(*) as total_suggestions,
         COUNT(*) FILTER (WHERE was_worn = true) as worn_suggestions,
         COUNT(*) FILTER (WHERE was_liked = true) as liked_suggestions,
         COUNT(*) FILTER (WHERE user_rating IS NOT NULL) as rated_suggestions,
         COALESCE(AVG(user_rating), 0) as avg_rating,
         COUNT(*) FILTER (WHERE user_rating >= 4) as high_rated_suggestions
       FROM daily_suggestions 
       WHERE user_id = $1`,
      [userId]
    );

    const recentResult = await query(
      `SELECT 
         COUNT(*) as recent_suggestions,
         COUNT(*) FILTER (WHERE was_worn = true) as recent_worn
       FROM daily_suggestions 
       WHERE user_id = $1 AND date >= CURRENT_DATE - INTERVAL '30 days'`,
      [userId]
    );

    return {
      success: true,
      stats: {
        ...result.rows[0],
        ...recentResult.rows[0],
        satisfaction_rate: result.rows[0].total_suggestions > 0 
          ? (result.rows[0].liked_suggestions / result.rows[0].total_suggestions * 100).toFixed(1)
          : 0,
        adoption_rate: result.rows[0].total_suggestions > 0
          ? (result.rows[0].worn_suggestions / result.rows[0].total_suggestions * 100).toFixed(1)
          : 0
      }
    };
  }

  // Get outfit suggestions for specific occasion
  async getSuggestionsForOccasion(
    userId: string, 
    occasion: string, 
    weatherData?: any
  ): Promise<{ success: boolean; suggestions: any[] }> {
    // Get user's wardrobe
    const wardrobeResult = await query(
      `SELECT * FROM clothing_items 
       WHERE user_id = $1 AND is_archived = false
       ORDER BY last_worn ASC NULLS FIRST`,
      [userId]
    );

    const clothingItems = wardrobeResult.rows;
    throwIf(clothingItems.length < 2, 'Need at least 2 clothing items to generate suggestions', 400, 'INSUFFICIENT_WARDROBE');

    // Get user preferences
    const userResult = await query(
      `SELECT style_aesthetic, preferred_colors, avoid_colors, 
              comfort_level, formality_preference
       FROM users WHERE id = $1`,
      [userId]
    );

    const userPreferences = userResult.rows[0];

    // Use provided weather data or get current weather
    if (!weatherData) {
      try {
        const weather = await this.weatherService.getCurrentWeatherByCity('San Francisco');
        weatherData = weather.current;
      } catch (error) {
        weatherData = { temperature: 20, condition: 'Clear' };
      }
    }

    // Generate suggestions
    const suggestions = await this.aiService.generateOutfitSuggestions(
      clothingItems,
      weatherData,
      userPreferences,
      occasion
    );

    return {
      success: true,
      suggestions: suggestions.slice(0, 5) // Return up to 5 suggestions
    };
  }

  // Regenerate suggestions for a date
  async regenerateSuggestions(userId: string, date?: string): Promise<{ success: boolean; suggestions: DailySuggestion[] }> {
    const targetDate = date ? new Date(date) : new Date();
    const dateStr = targetDate.toISOString().split('T')[0];

    // Delete existing suggestions for this date
    await query(
      'DELETE FROM daily_suggestions WHERE user_id = $1 AND date = $2',
      [userId, dateStr]
    );

    // Generate new suggestions
    const suggestions = await this.generateDailySuggestions(userId, targetDate);

    return {
      success: true,
      suggestions
    };
  }
} 