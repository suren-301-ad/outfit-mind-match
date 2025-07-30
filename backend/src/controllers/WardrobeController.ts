import { query, withTransaction } from '../database/connection';
import { 
  ValidationError, 
  NotFoundError,
  throwIf,
  throwNotFound 
} from '../middleware/errorHandler';
import { AIService } from '../services/AIService';
import { ImageService } from '../services/ImageService';

// Types
interface ClothingItemData {
  name: string;
  category: string;
  subcategory?: string;
  brand?: string;
  size?: string;
  primary_color: string;
  secondary_colors?: string[];
  pattern?: string;
  material?: string;
  style_tags: string[];
  season?: string[];
  weather_conditions?: string[];
  care_instructions?: string;
  washing_temperature?: number;
  dry_clean_only?: boolean;
  purchase_date?: Date;
  price?: number;
}

interface ClothingItem extends ClothingItemData {
  id: string;
  user_id: string;
  wear_count: number;
  last_worn?: Date;
  image_url: string;
  thumbnail_url?: string;
  background_removed_url?: string;
  ai_tags?: any;
  ai_confidence?: number;
  is_favorite: boolean;
  is_archived: boolean;
  condition: string;
  created_at: Date;
  updated_at: Date;
}

interface WearLog {
  date_worn?: Date;
  occasion?: string;
  weather_data?: any;
  rating?: number;
  notes?: string;
}

export class WardrobeController {
  private aiService = new AIService();
  private imageService = new ImageService();

  // Get user's clothing items with filtering and pagination
  async getClothingItems(userId: string, filters: any = {}): Promise<{ success: boolean; items: ClothingItem[]; total: number; pagination: any }> {
    const {
      q, category, color, style_tags, season, weather,
      limit = 20, offset = 0, sort_by = 'created_at', sort_order = 'desc'
    } = filters;

    let whereConditions = ['user_id = $1', 'is_archived = false'];
    let params: any[] = [userId];
    let paramCount = 2;

    // Add filters
    if (category) {
      whereConditions.push(`category = $${paramCount++}`);
      params.push(category);
    }
    if (color) {
      whereConditions.push(`primary_color ILIKE $${paramCount++}`);
      params.push(`%${color}%`);
    }
    if (style_tags) {
      const tags = Array.isArray(style_tags) ? style_tags : style_tags.split(',');
      whereConditions.push(`style_tags && $${paramCount++}`);
      params.push(tags);
    }
    if (season) {
      whereConditions.push(`season && ARRAY[$${paramCount++}]`);
      params.push(season);
    }
    if (weather) {
      whereConditions.push(`weather_conditions && ARRAY[$${paramCount++}]`);
      params.push(weather);
    }
    if (q) {
      whereConditions.push(`search_vector @@ plainto_tsquery($${paramCount++})`);
      params.push(q);
    }

    const whereClause = whereConditions.join(' AND ');
    const orderClause = `ORDER BY ${sort_by} ${sort_order.toUpperCase()}`;

    // Get total count
    const countResult = await query(
      `SELECT COUNT(*) FROM clothing_items WHERE ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    // Get items
    const itemsResult = await query(
      `SELECT * FROM clothing_items 
       WHERE ${whereClause} 
       ${orderClause}
       LIMIT $${paramCount++} OFFSET $${paramCount++}`,
      [...params, limit, offset]
    );

    return {
      success: true,
      items: itemsResult.rows,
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

  // Get specific clothing item
  async getClothingItemById(userId: string, itemId: string): Promise<{ success: boolean; item: ClothingItem }> {
    const result = await query(
      'SELECT * FROM clothing_items WHERE id = $1 AND user_id = $2',
      [itemId, userId]
    );

    throwNotFound('Clothing item not found');

    return {
      success: true,
      item: result.rows[0]
    };
  }

  // Add new clothing item
  async addClothingItem(userId: string, itemData: ClothingItemData, imageFile?: any): Promise<{ success: boolean; message: string; item: ClothingItem }> {
    throwIf(!imageFile, 'Image file is required', 400, 'IMAGE_REQUIRED');

    return withTransaction(async (client) => {
      try {
        console.log('Starting image processing...');
        
        // Process image with background removal
        let imageUrl: string;
        let thumbnailUrl: string;
        let backgroundRemovedUrl: string | null = null;
        
        try {
          const processedImage = await this.imageService.processClothingImage(imageFile);
          imageUrl = processedImage.imageUrl;
          thumbnailUrl = processedImage.thumbnailUrl;
          backgroundRemovedUrl = processedImage.backgroundRemovedUrl;
          console.log('Image processing completed:', { imageUrl, thumbnailUrl, backgroundRemovedUrl });
        } catch (imageError) {
          console.error('Image processing failed:', imageError);
          throw new Error('Failed to process image: ' + (imageError instanceof Error ? imageError.message : 'Unknown error'));
        }

        // Perform AI analysis for automatic tagging
        let aiAnalysis: { tags: any; confidence: number } = { tags: {}, confidence: 0 };
        try {
          const analysisResult = await this.aiService.analyzeClothingImage(imageUrl);
          aiAnalysis = {
            tags: analysisResult.tags,
            confidence: analysisResult.confidence
          };
          console.log('AI analysis completed:', aiAnalysis);
        } catch (aiError) {
          console.error('AI analysis failed, using fallback:', aiError);
          // Use fallback analysis
          aiAnalysis = {
            tags: {
              category: itemData.category || 'tops',
              colors: [itemData.primary_color],
              style_tags: itemData.style_tags || ['casual']
            },
            confidence: 0.5
          };
        }

        // Insert clothing item into database
        const insertQuery = `
          INSERT INTO clothing_items (
            user_id, name, category, subcategory, brand, size,
            primary_color, secondary_colors, pattern, material,
            style_tags, season, weather_conditions, care_instructions,
            washing_temperature, dry_clean_only, purchase_date, price,
            image_url, thumbnail_url, background_removed_url,
            ai_tags, ai_confidence, wear_count, is_favorite, is_archived, condition
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27
          ) RETURNING *
        `;

        const insertParams = [
          userId,
          itemData.name,
          itemData.category,
          itemData.subcategory || null,
          itemData.brand || null,
          itemData.size || null,
          itemData.primary_color,
          itemData.secondary_colors || null,
          itemData.pattern || null,
          itemData.material || null,
          itemData.style_tags,
          itemData.season || null,
          itemData.weather_conditions || null,
          itemData.care_instructions || null,
          itemData.washing_temperature || null,
          itemData.dry_clean_only || false,
          itemData.purchase_date || null,
          itemData.price || null,
          imageUrl,
          thumbnailUrl || null,
          backgroundRemovedUrl || null,
          JSON.stringify(aiAnalysis.tags),
          aiAnalysis.confidence,
          0, // wear_count
          false, // is_favorite
          false, // is_archived
          'good' // condition
        ];

        const result = await client.query(insertQuery, insertParams);
        const savedItem = result.rows[0];

        // Convert database result to ClothingItem interface
        const clothingItem: ClothingItem = {
          id: savedItem.id,
          user_id: savedItem.user_id,
          name: savedItem.name,
          category: savedItem.category,
          subcategory: savedItem.subcategory,
          brand: savedItem.brand,
          size: savedItem.size,
          primary_color: savedItem.primary_color,
          secondary_colors: savedItem.secondary_colors,
          pattern: savedItem.pattern,
          material: savedItem.material,
          style_tags: savedItem.style_tags,
          season: savedItem.season,
          weather_conditions: savedItem.weather_conditions,
          care_instructions: savedItem.care_instructions,
          washing_temperature: savedItem.washing_temperature,
          dry_clean_only: savedItem.dry_clean_only,
          purchase_date: savedItem.purchase_date,
          price: savedItem.price,
          wear_count: savedItem.wear_count,
          last_worn: savedItem.last_worn,
          image_url: savedItem.image_url,
          thumbnail_url: savedItem.thumbnail_url,
          background_removed_url: savedItem.background_removed_url,
          ai_tags: savedItem.ai_tags,
          ai_confidence: savedItem.ai_confidence,
          is_favorite: savedItem.is_favorite,
          is_archived: savedItem.is_archived,
          condition: savedItem.condition,
          created_at: savedItem.created_at,
          updated_at: savedItem.updated_at
        };

        console.log('Clothing item successfully saved to database:', clothingItem.id);

        return {
          success: true,
          message: 'Clothing item added successfully with background removal and AI analysis',
          item: clothingItem
        };
      } catch (error) {
        console.error('Error adding clothing item:', error);
        console.error('Error details:', {
          message: error instanceof Error ? error.message : 'Unknown error',
          stack: error instanceof Error ? error.stack : undefined,
          userId,
          itemData: JSON.stringify(itemData, null, 2)
        });
        throw new Error(`Failed to add clothing item: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    });
  }

  // Update clothing item
  async updateClothingItem(userId: string, itemId: string, itemData: Partial<ClothingItemData>, imageFile?: any): Promise<{ success: boolean; message: string; item: ClothingItem }> {
    return withTransaction(async (client) => {
      // Check if item exists and belongs to user
      const existingItem = await client.query(
        'SELECT * FROM clothing_items WHERE id = $1 AND user_id = $2',
        [itemId, userId]
      );
      throwIf(existingItem.rows.length === 0, 'Clothing item not found', 404, 'ITEM_NOT_FOUND');

      let imageUrls = {};
      if (imageFile) {
        imageUrls = await this.imageService.processClothingImage(imageFile);
      }

      // Build dynamic update query
      const updateFields: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      Object.entries(itemData).forEach(([key, value]) => {
        if (value !== undefined) {
          updateFields.push(`${key} = $${paramCount++}`);
          values.push(value);
        }
      });

      if (imageFile) {
        updateFields.push(`image_url = $${paramCount++}`);
        updateFields.push(`thumbnail_url = $${paramCount++}`);
        updateFields.push(`background_removed_url = $${paramCount++}`);
        values.push((imageUrls as any).imageUrl, (imageUrls as any).thumbnailUrl, (imageUrls as any).backgroundRemovedUrl);
      }

      updateFields.push(`updated_at = NOW()`);
      values.push(itemId, userId);

      const result = await client.query(
        `UPDATE clothing_items SET ${updateFields.join(', ')}
         WHERE id = $${paramCount++} AND user_id = $${paramCount++}
         RETURNING *`,
        values
      );

      return {
        success: true,
        message: 'Clothing item updated successfully',
        item: result.rows[0]
      };
    });
  }

  // Partially update clothing item
  async partialUpdateClothingItem(userId: string, itemId: string, updates: any): Promise<{ success: boolean; message: string; item: ClothingItem }> {
    const updateFields: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    Object.entries(updates).forEach(([key, value]) => {
      if (value !== undefined) {
        updateFields.push(`${key} = $${paramCount++}`);
        values.push(value);
      }
    });

    throwIf(updateFields.length === 0, 'No fields to update', 400, 'NO_UPDATE_FIELDS');

    updateFields.push(`updated_at = NOW()`);
    values.push(itemId, userId);

    const result = await query(
      `UPDATE clothing_items SET ${updateFields.join(', ')}
       WHERE id = $${paramCount++} AND user_id = $${paramCount++}
       RETURNING *`,
      values
    );

    throwIf(result.rows.length === 0, 'Clothing item not found', 404, 'ITEM_NOT_FOUND');

    return {
      success: true,
      message: 'Clothing item updated successfully',
      item: result.rows[0]
    };
  }

  // Delete clothing item
  async deleteClothingItem(userId: string, itemId: string): Promise<{ success: boolean; message: string }> {
    const result = await query(
      'DELETE FROM clothing_items WHERE id = $1 AND user_id = $2 RETURNING image_url',
      [itemId, userId]
    );

    throwIf(result.rows.length === 0, 'Clothing item not found', 404, 'ITEM_NOT_FOUND');

    // Clean up images
    if (result.rows[0].image_url) {
      await this.imageService.deleteImage(result.rows[0].image_url);
    }

    return {
      success: true,
      message: 'Clothing item deleted successfully'
    };
  }

  // Log wearing a clothing item
  async logWear(userId: string, itemId: string, wearData: WearLog): Promise<{ success: boolean; message: string }> {
    return withTransaction(async (client) => {
      // Check if item exists
      const item = await client.query(
        'SELECT id FROM clothing_items WHERE id = $1 AND user_id = $2',
        [itemId, userId]
      );
      throwIf(item.rows.length === 0, 'Clothing item not found', 404, 'ITEM_NOT_FOUND');

      const dateWorn = wearData.date_worn || new Date();

      // Create outfit log entry
      await client.query(
        `INSERT INTO outfit_logs (
          user_id, clothing_item_ids, occasion, date_worn, weather_data,
          overall_rating, notes
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          userId, [itemId], wearData.occasion, dateWorn,
          wearData.weather_data, wearData.rating, wearData.notes
        ]
      );

      // Update clothing item wear count and last worn
      await client.query(
        `UPDATE clothing_items 
         SET wear_count = wear_count + 1, last_worn = $1, updated_at = NOW()
         WHERE id = $2`,
        [dateWorn, itemId]
      );

      return {
        success: true,
        message: 'Wear logged successfully'
      };
    });
  }

  // Get wear history for item
  async getWearHistory(userId: string, itemId: string): Promise<{ success: boolean; history: any[] }> {
    const result = await query(
      `SELECT * FROM outfit_logs 
       WHERE user_id = $1 AND $2 = ANY(clothing_item_ids)
       ORDER BY date_worn DESC`,
      [userId, itemId]
    );

    return {
      success: true,
      history: result.rows
    };
  }

  // Get wardrobe statistics
  async getWardrobeStats(userId: string): Promise<{ success: boolean; stats: any }> {
    const result = await query(
      `SELECT 
         COUNT(*) as total_items,
         COUNT(DISTINCT category) as categories_count,
         COUNT(*) FILTER (WHERE last_worn IS NULL OR last_worn < CURRENT_DATE - INTERVAL '30 days') as unworn_items,
         COUNT(*) FILTER (WHERE wear_count = 0) as never_worn_items,
         COALESCE(AVG(wear_count), 0) as avg_wear_count,
         COUNT(*) FILTER (WHERE is_favorite = true) as favorite_items,
         COUNT(DISTINCT primary_color) as color_count
       FROM clothing_items 
       WHERE user_id = $1 AND is_archived = false`,
      [userId]
    );

    const categoryStats = await query(
      `SELECT category, COUNT(*) as count
       FROM clothing_items 
       WHERE user_id = $1 AND is_archived = false
       GROUP BY category
       ORDER BY count DESC`,
      [userId]
    );

    const colorStats = await query(
      `SELECT primary_color, COUNT(*) as count
       FROM clothing_items 
       WHERE user_id = $1 AND is_archived = false
       GROUP BY primary_color
       ORDER BY count DESC
       LIMIT 10`,
      [userId]
    );

    return {
      success: true,
      stats: {
        ...result.rows[0],
        categories: categoryStats.rows,
        top_colors: colorStats.rows
      }
    };
  }

  // Get categories with counts
  async getCategories(userId: string): Promise<{ success: boolean; categories: any[] }> {
    const result = await query(
      `SELECT category, COUNT(*) as count
       FROM clothing_items 
       WHERE user_id = $1 AND is_archived = false
       GROUP BY category
       ORDER BY category`,
      [userId]
    );

    return {
      success: true,
      categories: result.rows
    };
  }

  // Get color palette
  async getColorPalette(userId: string): Promise<{ success: boolean; colors: any[] }> {
    const result = await query(
      `SELECT primary_color, COUNT(*) as count
       FROM clothing_items 
       WHERE user_id = $1 AND is_archived = false
       GROUP BY primary_color
       ORDER BY count DESC`,
      [userId]
    );

    return {
      success: true,
      colors: result.rows
    };
  }

  // Get unworn items
  async getUnwornItems(userId: string, days: number = 30): Promise<{ success: boolean; items: ClothingItem[] }> {
    const result = await query(
      `SELECT * FROM clothing_items 
       WHERE user_id = $1 AND is_archived = false 
       AND (last_worn IS NULL OR last_worn < CURRENT_DATE - INTERVAL '${days} days')
       ORDER BY COALESCE(last_worn, created_at) ASC`,
      [userId]
    );

    return {
      success: true,
      items: result.rows
    };
  }

  // Search clothing items
  async searchClothingItems(userId: string, searchQuery: string, options: any = {}): Promise<{ success: boolean; items: ClothingItem[]; total: number }> {
    const { limit = 20 } = options;
    
    const result = await query(
      `SELECT *, ts_rank(search_vector, plainto_tsquery($2)) as rank
       FROM clothing_items 
       WHERE user_id = $1 AND is_archived = false 
       AND search_vector @@ plainto_tsquery($2)
       ORDER BY rank DESC, created_at DESC
       LIMIT $3`,
      [userId, searchQuery, limit]
    );

    return {
      success: true,
      items: result.rows,
      total: result.rows.length
    };
  }

  // Get similar items
  async getSimilarItems(userId: string, itemId: string): Promise<{ success: boolean; items: ClothingItem[] }> {
    const item = await query(
      'SELECT category, primary_color, style_tags FROM clothing_items WHERE id = $1 AND user_id = $2',
      [itemId, userId]
    );

    throwIf(item.rows.length === 0, 'Clothing item not found', 404, 'ITEM_NOT_FOUND');

    const { category, primary_color, style_tags } = item.rows[0];

    const result = await query(
      `SELECT * FROM clothing_items 
       WHERE user_id = $1 AND id != $2 AND is_archived = false
       AND (category = $3 OR primary_color = $4 OR style_tags && $5)
       ORDER BY 
         (CASE WHEN category = $3 THEN 3 ELSE 0 END +
          CASE WHEN primary_color = $4 THEN 2 ELSE 0 END +
          CASE WHEN style_tags && $5 THEN 1 ELSE 0 END) DESC,
         created_at DESC
       LIMIT 10`,
      [userId, itemId, category, primary_color, style_tags]
    );

    return {
      success: true,
      items: result.rows
    };
  }

  // Bulk operations
  async bulkUpdateFavorites(userId: string, itemIds: string[], isFavorite: boolean): Promise<{ success: boolean; message: string; updated: number }> {
    const result = await query(
      `UPDATE clothing_items 
       SET is_favorite = $1, updated_at = NOW()
       WHERE user_id = $2 AND id = ANY($3)`,
      [isFavorite, userId, itemIds]
    );

    return {
      success: true,
      message: `${result.rowCount} items updated`,
      updated: result.rowCount
    };
  }

  async bulkArchive(userId: string, itemIds: string[], isArchived: boolean): Promise<{ success: boolean; message: string; updated: number }> {
    const result = await query(
      `UPDATE clothing_items 
       SET is_archived = $1, updated_at = NOW()
       WHERE user_id = $2 AND id = ANY($3)`,
      [isArchived, userId, itemIds]
    );

    return {
      success: true,
      message: `${result.rowCount} items ${isArchived ? 'archived' : 'unarchived'}`,
      updated: result.rowCount
    };
  }

  async bulkDelete(userId: string, itemIds: string[]): Promise<{ success: boolean; message: string; deleted: number }> {
    return withTransaction(async (client) => {
      // Get image URLs for cleanup
      const imageResult = await client.query(
        'SELECT image_url FROM clothing_items WHERE user_id = $1 AND id = ANY($2)',
        [userId, itemIds]
      );

      // Delete items
      const deleteResult = await client.query(
        'DELETE FROM clothing_items WHERE user_id = $1 AND id = ANY($2)',
        [userId, itemIds]
      );

      // Clean up images
      for (const row of imageResult.rows) {
        if (row.image_url) {
          await this.imageService.deleteImage(row.image_url);
        }
      }

      return {
        success: true,
        message: `${deleteResult.rowCount || 0} items deleted`,
        deleted: deleteResult.rowCount || 0
      };
    });
  }
} 