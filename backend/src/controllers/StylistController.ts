import { query, withTransaction } from '../database/connection';
import { 
  ValidationError, 
  NotFoundError,
  throwIf,
  throwNotFound 
} from '../middleware/errorHandler';
import { AIStylistService, StylistMessage, StylistSession, StylistResponse } from '../services/AIStylistService';
import { WardrobeController } from './WardrobeController';

export class StylistController {
  private stylistService = new AIStylistService();
  private wardrobeController = new WardrobeController();

  // Send a message to the AI stylist
  async sendMessage(
    userId: string,
    message: string,
    sessionId?: string
  ): Promise<{
    success: boolean;
    message: string;
    sessionId: string;
    response: StylistResponse;
    conversation: StylistMessage[];
  }> {
    return withTransaction(async (client) => {
      // Get or create session
      let session: StylistSession;
      if (sessionId) {
        session = await this.getSessionInternal(userId, sessionId);
      } else {
        session = await this.createSession(userId);
      }

      // Get user's wardrobe and preferences
      const user = await client.query(
        'SELECT style_aesthetic, preferred_colors FROM users WHERE id = $1',
        [userId]
      );

      if (user.rows.length === 0) {
        throw new Error('User not found');
      }

      const userData = user.rows[0];
      const wardrobe = await this.wardrobeController.getClothingItems(userId, {});
      
      // Get current weather (if available)
      let weather = null;
      try {
        // This would integrate with your weather service
        // For now, we'll use a placeholder
        weather = {
          temperature: 22,
          condition: 'sunny',
          humidity: 60
        };
      } catch (error) {
        console.log('Weather data not available');
      }

      // Add user message to session
      const userMessage: StylistMessage = {
        role: 'user',
        content: message,
        timestamp: new Date()
      };

      session.messages.push(userMessage);

      // Generate AI response
      const response = await this.stylistService.generateStylistResponse(
        message,
        {
          userStyle: userData.style_aesthetic || 'casual',
          preferences: userData.preferred_colors || ['neutral'],
          wardrobe: wardrobe.items || [],
          weather,
          conversationHistory: session.messages.slice(-10) // Last 10 messages for context
        }
      );

      // Add AI response to session
      const aiMessage: StylistMessage = {
        role: 'assistant',
        content: response.message,
        timestamp: new Date()
      };

      session.messages.push(aiMessage);

      // Update session in database
      await client.query(
        `UPDATE stylist_sessions 
         SET messages = $1, updated_at = NOW()
         WHERE id = $2 AND user_id = $3`,
        [JSON.stringify(session.messages), sessionId, userId]
      );

      return {
        success: true,
        message: 'Message sent successfully',
        sessionId: session.id,
        response,
        conversation: session.messages
      };
    });
  }

  // Get or create a stylist session
  private async getSessionInternal(userId: string, sessionId: string): Promise<StylistSession> {
    const result = await query(
      'SELECT * FROM stylist_sessions WHERE id = $1 AND user_id = $2',
      [sessionId, userId]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Stylist session not found');
    }

    const sessionData = result.rows[0];
    return {
      id: sessionData.id,
      userId: sessionData.user_id,
      messages: sessionData.messages || [],
      context: sessionData.context || {
        userStyle: 'casual',
        preferences: ['neutral'],
        wardrobe: []
      },
      createdAt: sessionData.created_at,
      updatedAt: sessionData.updated_at
    };
  }

  // Create a new stylist session
  private async createSession(userId: string): Promise<StylistSession> {
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const session: StylistSession = {
      id: sessionId,
      userId,
      messages: [],
      context: {
        userStyle: 'casual',
        preferences: ['neutral'],
        wardrobe: []
      },
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await query(
      `INSERT INTO stylist_sessions (id, user_id, messages, context, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        session.id,
        session.userId,
        JSON.stringify(session.messages),
        JSON.stringify(session.context),
        session.createdAt,
        session.updatedAt
      ]
    );

    return session;
  }

  // Get user's stylist sessions
  async getUserSessions(userId: string): Promise<{
    success: boolean;
    sessions: StylistSession[];
  }> {
    const result = await query(
      `SELECT * FROM stylist_sessions 
       WHERE user_id = $1 
       ORDER BY updated_at DESC 
       LIMIT 20`,
      [userId]
    );

    const sessions = result.rows.map((row: any) => ({
      id: row.id,
      userId: row.user_id,
      messages: row.messages || [],
      context: row.context || {
        userStyle: 'casual',
        preferences: ['neutral'],
        wardrobe: []
      },
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));

    return {
      success: true,
      sessions
    };
  }

  // Get a specific session with messages
  async getSession(userId: string, sessionId: string): Promise<{
    success: boolean;
    session: StylistSession;
  }> {
    const session = await this.getSessionInternal(userId, sessionId);
    
    return {
      success: true,
      session
    };
  }

  // Generate outfit suggestions
  async generateOutfitSuggestions(
    userId: string,
    occasion?: string
  ): Promise<{
    success: boolean;
    message: string;
    suggestions: StylistResponse;
  }> {
    // Get user data and wardrobe
    const user = await query(
      'SELECT style_aesthetic, preferred_colors FROM users WHERE id = $1',
      [userId]
    );

    if (user.rows.length === 0) {
      throw new Error('User not found');
    }

    const userData = user.rows[0];
    const wardrobe = await this.wardrobeController.getClothingItems(userId, {});
    
    // Get current weather
    let weather = null;
    try {
      weather = {
        temperature: 22,
        condition: 'sunny',
        humidity: 60
      };
    } catch (error) {
      console.log('Weather data not available');
    }

    // Generate suggestions
    const suggestions = await this.stylistService.generateOutfitSuggestions({
      userStyle: userData.style_aesthetic || 'casual',
      preferences: userData.preferred_colors || ['neutral'],
      wardrobe: wardrobe.items || [],
      weather,
      occasion
    });

    return {
      success: true,
      message: 'Outfit suggestions generated successfully',
      suggestions
    };
  }

  // Analyze user's style preferences from conversation
  async analyzeStylePreferences(
    userId: string,
    sessionId: string
  ): Promise<{
    success: boolean;
    detectedStyle: string;
    colorPreferences: string[];
    confidence: number;
  }> {
    const sessionResult = await this.getSession(userId, sessionId);
    
    const analysis = await this.stylistService.analyzeStylePreferences(
      sessionResult.session.messages
    );

    // Update user preferences if confidence is high enough
    if (analysis.confidence > 0.7) {
      await query(
        `UPDATE users 
         SET style_aesthetic = $1, preferred_colors = $2, updated_at = NOW()
         WHERE id = $3`,
        [analysis.detectedStyle, analysis.colorPreferences, userId]
      );
    }

    return {
      success: true,
      detectedStyle: analysis.detectedStyle,
      colorPreferences: analysis.colorPreferences,
      confidence: analysis.confidence
    };
  }

  // Delete a stylist session
  async deleteSession(userId: string, sessionId: string): Promise<{
    success: boolean;
    message: string;
  }> {
    const result = await query(
      'DELETE FROM stylist_sessions WHERE id = $1 AND user_id = $2',
      [sessionId, userId]
    );

    if (result.rowCount === 0) {
      throw new NotFoundError('Stylist session not found');
    }

    return {
      success: true,
      message: 'Session deleted successfully'
    };
  }

  // Get stylist chat statistics
  async getStylistStats(userId: string): Promise<{
    success: boolean;
    stats: {
      totalSessions: number;
      totalMessages: number;
      averageSessionLength: number;
      mostActiveDay: string;
      preferredTopics: string[];
    };
  }> {
    const sessions = await query(
      `SELECT * FROM stylist_sessions WHERE user_id = $1`,
      [userId]
    );

    const totalSessions = sessions.rows.length;
    let totalMessages = 0;
    const sessionLengths: number[] = [];

    sessions.rows.forEach((session: any) => {
      const messages = session.messages || [];
      totalMessages += messages.length;
      sessionLengths.push(messages.length);
    });

    const averageSessionLength = sessionLengths.length > 0 
      ? sessionLengths.reduce((a, b) => a + b, 0) / sessionLengths.length 
      : 0;

    return {
      success: true,
      stats: {
        totalSessions,
        totalMessages,
        averageSessionLength: Math.round(averageSessionLength),
        mostActiveDay: 'Today', // This would be calculated from actual data
        preferredTopics: ['outfit suggestions', 'style advice', 'wardrobe organization']
      }
    };
  }

  // Get quick style advice
  async getQuickAdvice(userId: string, question: string): Promise<{
    success: boolean;
    message: string;
    advice: StylistResponse;
  }> {
    const user = await query(
      'SELECT style_aesthetic, preferred_colors FROM users WHERE id = $1',
      [userId]
    );

    if (user.rows.length === 0) {
      throw new Error('User not found');
    }

    const userData = user.rows[0];
    const advice = await this.stylistService.generateQuickAdvice(
      question,
      userData.style_aesthetic || 'casual',
      userData.preferred_colors || ['neutral']
    );

    return {
      success: true,
      message: 'Quick advice generated successfully',
      advice
    };
  }

  // Get trending style topics
  async getTrendingTopics(): Promise<{
    success: boolean;
    topics: string[];
  }> {
    const topics = await this.stylistService.getTrendingTopics();

    return {
      success: true,
      topics
    };
  }
} 