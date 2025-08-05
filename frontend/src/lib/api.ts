// API Client for Wearable Backend
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Types
export interface User {
  id: string;
  email: string;
  display_name: string;
  username?: string;
  avatar_url?: string;
  style_aesthetic: string;
  preferred_colors: string[];
  avoid_colors: string[];
  comfort_level: number;
  formality_preference: string;
  weather_sensitivity: boolean;
  is_premium: boolean;
  email_verified: boolean;
  created_at: string;
}

export interface ClothingItem {
  id: string;
  name: string;
  category: string;
  subcategory?: string;
  brand?: string;
  size?: string;
  primary_color: string;
  secondary_colors: string[];
  pattern?: string;
  material?: string;
  style_tags: string[];
  season: string[];
  weather_conditions: string[];
  care_instructions?: string;
  washing_temperature?: number;
  dry_clean_only: boolean;
  wear_count: number;
  last_worn?: string;
  purchase_date?: string;
  price?: number;
  image_url: string;
  thumbnail_url?: string;
  background_removed_url?: string;
  ai_tags?: any;
  ai_confidence?: number;
  is_favorite: boolean;
  is_archived: boolean;
  condition: string;
  created_at: string;
  updated_at: string;
}

export interface DailySuggestion {
  id: string;
  date: string;
  occasion: string;
  weather_data: any;
  location_data: any;
  primary_outfit: any;
  alternative_outfits: any;
  styling_tips: string[];
  color_reasoning: string;
  weather_reasoning: string;
  style_reasoning: string;
  user_rating?: number;
  user_feedback?: string;
  was_worn: boolean;
  was_liked: boolean;
  confidence_score: number;
  created_at: string;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  user?: User;
  tokens?: AuthTokens;
  items?: T[];
  total?: number;
  page?: number;
  limit?: number;
}

export interface ApiError {
  success: false;
  message: string;
  code?: string;
  details?: any;
  timestamp: string;
}

// Storage utilities
class TokenStorage {
  private static ACCESS_TOKEN_KEY = 'wearable_access_token';
  private static REFRESH_TOKEN_KEY = 'wearable_refresh_token';

  static getAccessToken(): string | null {
    return localStorage.getItem(this.ACCESS_TOKEN_KEY);
  }

  static setAccessToken(token: string): void {
    localStorage.setItem(this.ACCESS_TOKEN_KEY, token);
  }

  static getRefreshToken(): string | null {
    return localStorage.getItem(this.REFRESH_TOKEN_KEY);
  }

  static setRefreshToken(token: string): void {
    localStorage.setItem(this.REFRESH_TOKEN_KEY, token);
  }

  static setTokens(tokens: AuthTokens): void {
    this.setAccessToken(tokens.access_token);
    this.setRefreshToken(tokens.refresh_token);
  }

  static clearTokens(): void {
    localStorage.removeItem(this.ACCESS_TOKEN_KEY);
    localStorage.removeItem(this.REFRESH_TOKEN_KEY);
  }
}

// API Client Class
class WearableAPI {
  private baseURL: string;
  private isRefreshing = false;
  private refreshPromise: Promise<string> | null = null;

  constructor(baseURL: string = API_BASE_URL) {
    this.baseURL = baseURL;
  }

  // Make HTTP requests with automatic token refresh
  private async request<T = any>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    
    // Add authentication header if available
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    const accessToken = TokenStorage.getAccessToken();
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }

    let response = await fetch(url, {
      ...options,
      headers,
    });

    // Handle token refresh for 401 errors
    if (response.status === 401 && accessToken) {
      const newToken = await this.refreshAccessToken();
      if (newToken) {
        headers.Authorization = `Bearer ${newToken}`;
        response = await fetch(url, {
          ...options,
          headers,
        });
      }
    }

    if (!response.ok) {
      const errorData: ApiError = await response.json();
      throw new Error(errorData.message || `HTTP Error: ${response.status}`);
    }

    return response.json();
  }

  // Refresh access token
  private async refreshAccessToken(): Promise<string | null> {
    if (this.isRefreshing) {
      return this.refreshPromise;
    }

    this.isRefreshing = true;
    this.refreshPromise = this.performTokenRefresh();

    try {
      const newToken = await this.refreshPromise;
      return newToken;
    } finally {
      this.isRefreshing = false;
      this.refreshPromise = null;
    }
  }

  private async performTokenRefresh(): Promise<string | null> {
    const refreshToken = TokenStorage.getRefreshToken();
    if (!refreshToken) {
      TokenStorage.clearTokens();
      window.location.href = '/login';
      return null;
    }

    try {
      const response = await fetch(`${this.baseURL}/api/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });

      if (!response.ok) {
        throw new Error('Token refresh failed');
      }

      const data: ApiResponse = await response.json();
      if (data.tokens) {
        TokenStorage.setTokens(data.tokens);
        return data.tokens.access_token;
      }

      return null;
    } catch (error) {
      console.error('Token refresh failed:', error);
      TokenStorage.clearTokens();
      window.location.href = '/login';
      return null;
    }
  }

  // Make requests without JSON content type (for file uploads)
  private async requestFormData<T = any>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    
    const headers: HeadersInit = {
      ...options.headers,
    };

    const accessToken = TokenStorage.getAccessToken();
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const errorData: ApiError = await response.json();
      throw new Error(errorData.message || `HTTP Error: ${response.status}`);
    }

    return response.json();
  }

  // =============================================
  // AUTHENTICATION METHODS
  // =============================================

  async register(userData: {
    email: string;
    password: string;
    display_name: string;
    username?: string;
    style_aesthetic?: string;
  }): Promise<ApiResponse<User>> {
    const response = await this.request<ApiResponse<User>>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });

    if (response.tokens) {
      TokenStorage.setTokens(response.tokens);
    }

    return response;
  }

  async login(credentials: {
    email: string;
    password: string;
  }): Promise<ApiResponse<User>> {
    const response = await this.request<ApiResponse<User>>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });

    if (response.tokens) {
      TokenStorage.setTokens(response.tokens);
    }

    return response;
  }

  async logout(): Promise<void> {
    const refreshToken = TokenStorage.getRefreshToken();
    
    try {
      await this.request('/api/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      TokenStorage.clearTokens();
    }
  }

  async getCurrentUser(): Promise<ApiResponse<User>> {
    return this.request<ApiResponse<User>>('/api/auth/me');
  }

  async updateProfile(profileData: Partial<User>): Promise<ApiResponse<User>> {
    return this.request<ApiResponse<User>>('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  }

  // =============================================
  // WARDROBE METHODS
  // =============================================

  async getClothingItems(params?: {
    category?: string;
    color?: string;
    style_tags?: string[];
    season?: string;
    weather?: string;
    limit?: number;
    offset?: number;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
  }): Promise<ApiResponse<ClothingItem[]>> {
    const queryParams = params ? new URLSearchParams(params as any).toString() : '';
    return this.request<ApiResponse<ClothingItem[]>>(
      `/api/wardrobe${queryParams ? `?${queryParams}` : ''}`
    );
  }

  async getClothingItem(id: string): Promise<ApiResponse<ClothingItem>> {
    return this.request<ApiResponse<ClothingItem>>(`/api/wardrobe/${id}`);
  }

  async addClothingItem(
    itemData: Omit<ClothingItem, 'id' | 'created_at' | 'updated_at' | 'wear_count' | 'image_url'>,
    imageFile: File
  ): Promise<ApiResponse<ClothingItem>> {
    const formData = new FormData();
    formData.append('image', imageFile);
    
    // Append all item data to form
    Object.entries(itemData).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        formData.append(key, JSON.stringify(value));
      } else if (value !== undefined && value !== null) {
        formData.append(key, value.toString());
      }
    });

    return this.requestFormData<ApiResponse<ClothingItem>>('/api/wardrobe', {
      method: 'POST',
      body: formData,
    });
  }

  async updateClothingItem(
    id: string,
    itemData: Partial<ClothingItem>,
    imageFile?: File
  ): Promise<ApiResponse<ClothingItem>> {
    if (imageFile) {
      const formData = new FormData();
      formData.append('image', imageFile);
      
      Object.entries(itemData).forEach(([key, value]) => {
        if (Array.isArray(value)) {
          formData.append(key, JSON.stringify(value));
        } else if (value !== undefined && value !== null) {
          formData.append(key, value.toString());
        }
      });

      return this.requestFormData<ApiResponse<ClothingItem>>(`/api/wardrobe/${id}`, {
        method: 'PUT',
        body: formData,
      });
    } else {
      return this.request<ApiResponse<ClothingItem>>(`/api/wardrobe/${id}`, {
        method: 'PUT',
        body: JSON.stringify(itemData),
      });
    }
  }

  async deleteClothingItem(id: string): Promise<ApiResponse> {
    return this.request<ApiResponse>(`/api/wardrobe/${id}`, {
      method: 'DELETE',
    });
  }

  async logWear(id: string, wearData: {
    date_worn?: string;
    occasion?: string;
    rating?: number;
    notes?: string;
  }): Promise<ApiResponse> {
    return this.request<ApiResponse>(`/api/wardrobe/${id}/wear`, {
      method: 'POST',
      body: JSON.stringify(wearData),
    });
  }

  async getWardrobeStats(): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('/api/wardrobe/stats');
  }

  async searchClothingItems(query: string, options?: {
    limit?: number;
  }): Promise<ApiResponse<ClothingItem[]>> {
    const params = new URLSearchParams({ q: query, ...options } as any);
    return this.request<ApiResponse<ClothingItem[]>>(`/api/wardrobe/search?${params}`);
  }

  // =============================================
  // SUGGESTIONS METHODS
  // =============================================

  async getDailySuggestions(date?: string): Promise<ApiResponse<DailySuggestion[]>> {
    const params = date ? `?date=${date}` : '';
    return this.request<ApiResponse<DailySuggestion[]>>(`/api/suggestions/daily${params}`);
  }

  async regenerateDailySuggestions(date?: string): Promise<ApiResponse<DailySuggestion[]>> {
    return this.request<ApiResponse<DailySuggestion[]>>('/api/suggestions/daily/regenerate', {
      method: 'POST',
      body: JSON.stringify({ date }),
    });
  }

  async rateSuggestion(id: string, rating: number, feedback?: string): Promise<ApiResponse> {
    return this.request<ApiResponse>(`/api/suggestions/${id}/rate`, {
      method: 'POST',
      body: JSON.stringify({ rating, feedback }),
    });
  }

  // =============================================
  // GEMINI CHAT METHODS
  // =============================================

  async sendGeminiMessage(message: string, context?: any): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ message, context }),
    });
  }

  async analyzeOutfitWithGemini(imageFile: File, message?: string): Promise<ApiResponse<any>> {
    const formData = new FormData();
    formData.append('image', imageFile);
    if (message) {
      formData.append('message', message);
    }

    return this.requestFormData<ApiResponse<any>>('/api/ai/chat/analyze-outfit', {
      method: 'POST',
      body: formData,
    });
  }

  async getGeminiChatHistory(): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('/api/ai/chat/history');
  }

  async clearGeminiChatHistory(): Promise<ApiResponse> {
    return this.request<ApiResponse>('/api/ai/chat/history', {
      method: 'DELETE',
    });
  }

  // =============================================
  // AI STYLIST METHODS
  // =============================================

  async sendStylistMessage(message: string, sessionId?: string): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('/api/stylist/message', {
      method: 'POST',
      body: JSON.stringify({ message, sessionId }),
    });
  }

  async getStylistSessions(): Promise<ApiResponse<any[]>> {
    return this.request<ApiResponse<any[]>>('/api/stylist/sessions');
  }

  async getStylistSession(sessionId: string): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>(`/api/stylist/sessions/${sessionId}`);
  }

  async deleteStylistSession(sessionId: string): Promise<ApiResponse> {
    return this.request<ApiResponse>(`/api/stylist/sessions/${sessionId}`, {
      method: 'DELETE',
    });
  }

  async generateOutfitSuggestions(occasion?: string): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('/api/stylist/outfit-suggestions', {
      method: 'POST',
      body: JSON.stringify({ occasion }),
    });
  }

  async analyzeStylePreferences(sessionId: string): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('/api/stylist/analyze-preferences', {
      method: 'POST',
      body: JSON.stringify({ sessionId }),
    });
  }

  async getStylistStats(): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('/api/stylist/stats');
  }

  async getQuickAdvice(question: string): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('/api/stylist/quick-advice', {
      method: 'POST',
      body: JSON.stringify({ question }),
    });
  }

  async startStyleQuiz(): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('/api/stylist/style-quiz', {
      method: 'POST',
    });
  }

  async submitQuizAnswer(quizId: string, questionId: number, answer: string): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('/api/stylist/quiz-answer', {
      method: 'POST',
      body: JSON.stringify({ quizId, questionId, answer }),
    });
  }

  async getTrendingTopics(): Promise<ApiResponse<any[]>> {
    return this.request<ApiResponse<any[]>>('/api/stylist/trending-topics');
  }

  async submitStylistFeedback(rating: number, feedback?: string, sessionId?: string): Promise<ApiResponse> {
    return this.request<ApiResponse>('/api/stylist/feedback', {
      method: 'POST',
      body: JSON.stringify({ rating, feedback, sessionId }),
    });
  }

  // =============================================
  // UTILITY METHODS
  // =============================================

  async healthCheck(): Promise<any> {
    return this.request('/health');
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return !!TokenStorage.getAccessToken();
  }

  // Get current user from token (without API call)
  getCurrentUserFromToken(): Partial<User> | null {
    const token = TokenStorage.getAccessToken();
    if (!token) return null;

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return {
        id: payload.id,
        email: payload.email,
      };
    } catch (error) {
      return null;
    }
  }
}

// Create and export API instance
export const api = new WearableAPI();

// Export utility functions
export { TokenStorage };

// Export types
export type { ApiResponse, ApiError }; 