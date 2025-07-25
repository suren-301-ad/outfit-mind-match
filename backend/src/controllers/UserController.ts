import { query, withTransaction } from '../database/connection';
import { ImageService } from '../services/ImageService';
import { 
  ValidationError, 
  NotFoundError,
  throwIf,
  throwNotFound 
} from '../middleware/errorHandler';

interface UserProfile {
  id: string;
  email: string;
  display_name: string;
  username?: string;
  avatar_url?: string;
  bio?: string;
  location?: string;
  website?: string;
  birth_date?: Date;
  style_aesthetic: string;
  preferred_colors: string[];
  avoid_colors: string[];
  comfort_level: number;
  formality_preference: string;
  weather_sensitivity: boolean;
  is_premium: boolean;
  email_verified: boolean;
  created_at: Date;
  updated_at: Date;
}

interface UserPreferences {
  notification_preferences: any;
  privacy_settings: any;
  theme: string;
  language: string;
  timezone: string;
}

interface UserActivity {
  id: string;
  activity_type: string;
  activity_data: any;
  device_info: any;
  created_at: Date;
}

export class UserController {
  private imageService = new ImageService();

  // Get complete user profile
  async getUserProfile(userId: string): Promise<{ success: boolean; profile: UserProfile }> {
    const result = await query(
      `SELECT id, email, display_name, username, avatar_url, bio, location, 
              website, birth_date, style_aesthetic, preferred_colors, avoid_colors,
              comfort_level, formality_preference, weather_sensitivity, is_premium,
              email_verified, created_at, updated_at
       FROM users WHERE id = $1`,
      [userId]
    );

    throwNotFound('User profile not found');

    return {
      success: true,
      profile: result.rows[0]
    };
  }

  // Update user profile information
  async updateUserProfile(userId: string, profileData: Partial<UserProfile>): Promise<{ success: boolean; message: string; profile: UserProfile }> {
    // Build dynamic update query
    const updateFields: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    const allowedFields = [
      'display_name', 'username', 'bio', 'location', 'website', 'birth_date',
      'avatar_url'
    ];

    Object.entries(profileData).forEach(([key, value]) => {
      if (allowedFields.includes(key) && value !== undefined) {
        updateFields.push(`${key} = $${paramCount++}`);
        values.push(value);
      }
    });

    throwIf(updateFields.length === 0, 'No valid fields to update', 400, 'NO_UPDATE_FIELDS');

    updateFields.push(`updated_at = NOW()`);
    values.push(userId);

    const result = await query(
      `UPDATE users SET ${updateFields.join(', ')}
       WHERE id = $${paramCount}
       RETURNING id, email, display_name, username, avatar_url, bio, location,
                 website, birth_date, style_aesthetic, preferred_colors, avoid_colors,
                 comfort_level, formality_preference, weather_sensitivity, is_premium,
                 email_verified, created_at, updated_at`,
      values
    );

    throwIf(result.rows.length === 0, 'User not found', 404, 'USER_NOT_FOUND');

    return {
      success: true,
      message: 'Profile updated successfully',
      profile: result.rows[0]
    };
  }

  // Get user preferences
  async getUserPreferences(userId: string): Promise<{ success: boolean; preferences: any }> {
    const result = await query(
      `SELECT notification_preferences, privacy_settings, theme, language, timezone
       FROM user_preferences WHERE user_id = $1`,
      [userId]
    );

    // If no preferences exist, create default ones
    if (result.rows.length === 0) {
      const defaultPreferences = await this.createDefaultPreferences(userId);
      return {
        success: true,
        preferences: defaultPreferences
      };
    }

    return {
      success: true,
      preferences: result.rows[0]
    };
  }

  // Update user preferences
  async updateUserPreferences(userId: string, preferences: Partial<UserPreferences>): Promise<{ success: boolean; message: string; preferences: any }> {
    return withTransaction(async (client) => {
      // Check if preferences exist
      const existingResult = await client.query(
        'SELECT id FROM user_preferences WHERE user_id = $1',
        [userId]
      );

      const updateFields: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      Object.entries(preferences).forEach(([key, value]) => {
        if (value !== undefined) {
          updateFields.push(`${key} = $${paramCount++}`);
          values.push(typeof value === 'object' ? JSON.stringify(value) : value);
        }
      });

      if (existingResult.rows.length === 0) {
        // Create new preferences record
        const result = await client.query(
          `INSERT INTO user_preferences (
            user_id, notification_preferences, privacy_settings, theme, language, timezone
          ) VALUES ($1, $2, $3, $4, $5, $6)
          RETURNING *`,
          [
            userId,
            JSON.stringify(preferences.notification_preferences || {}),
            JSON.stringify(preferences.privacy_settings || {}),
            preferences.theme || 'auto',
            preferences.language || 'en',
            preferences.timezone || 'UTC'
          ]
        );

        return {
          success: true,
          message: 'Preferences created successfully',
          preferences: result.rows[0]
        };
      } else {
        // Update existing preferences
        throwIf(updateFields.length === 0, 'No valid fields to update', 400, 'NO_UPDATE_FIELDS');

        updateFields.push(`updated_at = NOW()`);
        values.push(userId);

        const result = await client.query(
          `UPDATE user_preferences SET ${updateFields.join(', ')}
           WHERE user_id = $${paramCount}
           RETURNING *`,
          values
        );

        return {
          success: true,
          message: 'Preferences updated successfully',
          preferences: result.rows[0]
        };
      }
    });
  }

  // Create default preferences
  private async createDefaultPreferences(userId: string): Promise<any> {
    const defaultPreferences = {
      notification_preferences: {
        email_notifications: true,
        push_notifications: true,
        suggestion_reminders: true,
        wear_reminders: true,
        new_features: true
      },
      privacy_settings: {
        profile_visibility: 'public',
        wardrobe_visibility: 'private',
        activity_visibility: 'friends',
        allow_friend_requests: true
      },
      theme: 'auto',
      language: 'en',
      timezone: 'UTC'
    };

    const result = await query(
      `INSERT INTO user_preferences (
        user_id, notification_preferences, privacy_settings, theme, language, timezone
      ) VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *`,
      [
        userId,
        JSON.stringify(defaultPreferences.notification_preferences),
        JSON.stringify(defaultPreferences.privacy_settings),
        defaultPreferences.theme,
        defaultPreferences.language,
        defaultPreferences.timezone
      ]
    );

    return result.rows[0];
  }

  // Get user activity log
  async getUserActivity(userId: string, options: { limit?: number; offset?: number } = {}): Promise<{ success: boolean; activities: UserActivity[]; total: number; pagination: any }> {
    const { limit = 20, offset = 0 } = options;

    // Get total count
    const countResult = await query(
      'SELECT COUNT(*) FROM user_activities WHERE user_id = $1',
      [userId]
    );
    const total = parseInt(countResult.rows[0].count);

    // Get activities
    const activitiesResult = await query(
      `SELECT id, activity_type, activity_data, device_info, created_at
       FROM user_activities
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    return {
      success: true,
      activities: activitiesResult.rows,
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

  // Get user statistics
  async getUserStats(userId: string): Promise<{ success: boolean; stats: any }> {
    const [wardrobeStats, suggestionStats, activityStats] = await Promise.all([
      // Wardrobe statistics
      query(
        `SELECT 
           COUNT(*) as total_items,
           COUNT(DISTINCT category) as categories_count,
           COUNT(*) FILTER (WHERE last_worn IS NULL OR last_worn < CURRENT_DATE - INTERVAL '30 days') as unworn_items,
           COALESCE(AVG(wear_count), 0) as avg_wear_count,
           COUNT(*) FILTER (WHERE is_favorite = true) as favorite_items
         FROM clothing_items 
         WHERE user_id = $1 AND is_archived = false`,
        [userId]
      ),
      
      // Suggestion statistics
      query(
        `SELECT 
           COUNT(*) as total_suggestions,
           COUNT(*) FILTER (WHERE was_worn = true) as worn_suggestions,
           COUNT(*) FILTER (WHERE was_liked = true) as liked_suggestions,
           COALESCE(AVG(user_rating), 0) as avg_rating
         FROM daily_suggestions 
         WHERE user_id = $1`,
        [userId]
      ),
      
      // Activity statistics
      query(
        `SELECT 
           COUNT(*) as total_activities,
           COUNT(DISTINCT DATE(created_at)) as active_days,
           MAX(created_at) as last_activity
         FROM user_activities 
         WHERE user_id = $1 AND created_at >= CURRENT_DATE - INTERVAL '30 days'`,
        [userId]
      )
    ]);

    return {
      success: true,
      stats: {
        wardrobe: wardrobeStats.rows[0],
        suggestions: suggestionStats.rows[0],
        activity: activityStats.rows[0],
        account_age_days: await this.getAccountAge(userId)
      }
    };
  }

  // Get account age in days
  private async getAccountAge(userId: string): Promise<number> {
    const result = await query(
      'SELECT EXTRACT(DAY FROM NOW() - created_at) as age_days FROM users WHERE id = $1',
      [userId]
    );
    return parseInt(result.rows[0]?.age_days || 0);
  }

  // Upload user avatar
  async uploadAvatar(userId: string, file: any): Promise<{ success: boolean; message: string; avatar_url: string }> {
    throwIf(!file, 'Avatar file is required', 400, 'FILE_REQUIRED');

    // Validate image file
    const validation = ImageService.validateImageFile(file);
    throwIf(!validation.valid, validation.error!, 400, 'INVALID_FILE');

    // Process avatar image
    const processedImage = await this.imageService.processClothingImage(file);

    // Update user avatar URL
    await query(
      'UPDATE users SET avatar_url = $1, updated_at = NOW() WHERE id = $2',
      [processedImage.imageUrl, userId]
    );

    return {
      success: true,
      message: 'Avatar uploaded successfully',
      avatar_url: processedImage.imageUrl
    };
  }

  // Remove user avatar
  async removeAvatar(userId: string): Promise<{ success: boolean; message: string }> {
    const result = await query(
      'UPDATE users SET avatar_url = NULL, updated_at = NOW() WHERE id = $1 RETURNING avatar_url',
      [userId]
    );

    throwIf(result.rows.length === 0, 'User not found', 404, 'USER_NOT_FOUND');

    return {
      success: true,
      message: 'Avatar removed successfully'
    };
  }

  // Get user notifications
  async getNotifications(userId: string, options: { limit?: number; offset?: number; unread_only?: boolean } = {}): Promise<{ success: boolean; notifications: any[]; total: number; pagination: any }> {
    const { limit = 20, offset = 0, unread_only = false } = options;

    let whereClause = 'user_id = $1';
    const params = [userId];
    
    if (unread_only) {
      whereClause += ' AND is_read = false';
    }

    // Get total count
    const countResult = await query(
      `SELECT COUNT(*) FROM notifications WHERE ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    // Get notifications
    const notificationsResult = await query(
      `SELECT id, type, title, message, data, action_url, is_read, created_at
       FROM notifications
       WHERE ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    );

    return {
      success: true,
      notifications: notificationsResult.rows,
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

  // Mark notification as read
  async markNotificationAsRead(userId: string, notificationId: string): Promise<{ success: boolean; message: string }> {
    const result = await query(
      'UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2',
      [notificationId, userId]
    );

    throwIf(result.rowCount === 0, 'Notification not found', 404, 'NOTIFICATION_NOT_FOUND');

    return {
      success: true,
      message: 'Notification marked as read'
    };
  }

  // Mark all notifications as read
  async markAllNotificationsAsRead(userId: string): Promise<{ success: boolean; message: string; updated_count: number }> {
    const result = await query(
      'UPDATE notifications SET is_read = true WHERE user_id = $1 AND is_read = false',
      [userId]
    );

    return {
      success: true,
      message: 'All notifications marked as read',
      updated_count: result.rowCount
    };
  }

  // Delete notification
  async deleteNotification(userId: string, notificationId: string): Promise<{ success: boolean; message: string }> {
    const result = await query(
      'DELETE FROM notifications WHERE id = $1 AND user_id = $2',
      [notificationId, userId]
    );

    throwIf(result.rowCount === 0, 'Notification not found', 404, 'NOTIFICATION_NOT_FOUND');

    return {
      success: true,
      message: 'Notification deleted successfully'
    };
  }

  // Log user activity
  async logActivity(userId: string, activityType: string, activityData: any = {}, deviceInfo: any = {}): Promise<void> {
    try {
      await query(
        `INSERT INTO user_activities (user_id, activity_type, activity_data, device_info)
         VALUES ($1, $2, $3, $4)`,
        [userId, activityType, JSON.stringify(activityData), JSON.stringify(deviceInfo)]
      );
    } catch (error) {
      console.error('Failed to log user activity:', error);
      // Don't throw error for activity logging failures
    }
  }

  // Create notification
  async createNotification(userId: string, notification: {
    type: string;
    title: string;
    message: string;
    data?: any;
    action_url?: string;
    send_push?: boolean;
    send_email?: boolean;
  }): Promise<{ success: boolean; notification_id: string }> {
    const result = await query(
      `INSERT INTO notifications (
        user_id, type, title, message, data, action_url, send_push, send_email
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id`,
      [
        userId,
        notification.type,
        notification.title,
        notification.message,
        notification.data ? JSON.stringify(notification.data) : null,
        notification.action_url,
        notification.send_push || false,
        notification.send_email || false
      ]
    );

    return {
      success: true,
      notification_id: result.rows[0].id
    };
  }
} 