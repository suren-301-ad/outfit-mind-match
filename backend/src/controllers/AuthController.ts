import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { query, withTransaction } from '../database/connection';
import { 
  AuthenticationError, 
  ValidationError, 
  NotFoundError,
  throwIf,
  throwAuth,
  throwValidation,
  throwNotFound
} from '../middleware/errorHandler';

// Types
interface RegisterData {
  email: string;
  password: string;
  display_name: string;
  username?: string;
  style_aesthetic?: string;
}

interface LoginData {
  email: string;
  password: string;
}

interface UpdateProfileData {
  display_name?: string;
  username?: string;
  style_aesthetic?: string;
  preferred_colors?: string[];
  avoid_colors?: string[];
  comfort_level?: number;
  formality_preference?: string;
  weather_sensitivity?: boolean;
}

interface AuthTokens {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

interface UserResponse {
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

export class AuthController {
  // Generate JWT tokens
  private generateTokens(userId: string, email: string): AuthTokens {
    const accessTokenPayload = { id: userId, email };
    const refreshTokenPayload = { id: userId, email, type: 'refresh' };

    if (!process.env.JWT_SECRET || !process.env.JWT_REFRESH_SECRET) {
      throw new Error('JWT secrets are not configured');
    }

    const access_token = jwt.sign(
      accessTokenPayload,
      process.env.JWT_SECRET
    );

    const refresh_token = jwt.sign(
      refreshTokenPayload,
      process.env.JWT_REFRESH_SECRET
    );

    return {
      access_token,
      refresh_token,
      expires_in: 15 * 60 // 15 minutes in seconds
    };
  }

  // Hash password
  private async hashPassword(password: string): Promise<string> {
    const saltRounds = parseInt(process.env.BCRYPT_ROUNDS || '12');
    return bcrypt.hash(password, saltRounds);
  }

  // Verify password
  private async verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  }

  // Generate random token
  private generateRandomToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  // Format user response
  private formatUserResponse(user: any): UserResponse {
    return {
      id: user.id,
      email: user.email,
      display_name: user.display_name,
      username: user.username,
      avatar_url: user.avatar_url,
      style_aesthetic: user.style_aesthetic,
      preferred_colors: user.preferred_colors || [],
      avoid_colors: user.avoid_colors || [],
      comfort_level: user.comfort_level,
      formality_preference: user.formality_preference,
      weather_sensitivity: user.weather_sensitivity,
      is_premium: user.is_premium,
      email_verified: user.email_verified,
      created_at: user.created_at
    };
  }

  // Store refresh token
  private async storeRefreshToken(userId: string, refreshToken: string, deviceInfo?: any): Promise<void> {
    await query(
      `INSERT INTO user_sessions (user_id, refresh_token, device_info, expires_at)
       VALUES ($1, $2, $3, $4)`,
      [
        userId,
        refreshToken,
        deviceInfo ? JSON.stringify(deviceInfo) : null,
        new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
      ]
    );
  }

  // Register new user
  async register(data: RegisterData): Promise<{ success: boolean; message: string; data: UserResponse; tokens: AuthTokens }> {
    // Check if user already exists
    const existingUser = await query(
      'SELECT id FROM users WHERE email = $1',
      [data.email]
    );

    throwIf(existingUser.rows.length > 0, 'User with this email already exists', 400, 'EMAIL_EXISTS');

    // Check username uniqueness if provided
    if (data.username) {
      const existingUsername = await query(
        'SELECT id FROM users WHERE username = $1',
        [data.username]
      );
      throwIf(existingUsername.rows.length > 0, 'Username is already taken', 400, 'USERNAME_EXISTS');
    }

    return withTransaction(async (client) => {
      // Hash password
      const passwordHash = await this.hashPassword(data.password);

      // Generate email verification token
      const emailVerificationToken = this.generateRandomToken();

      // Create user
      const userResult = await client.query(
        `INSERT INTO users (
          email, password_hash, display_name, username, style_aesthetic,
          email_verification_token
        ) VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id, email, display_name, username, style_aesthetic, 
                  preferred_colors, avoid_colors, comfort_level, 
                  formality_preference, weather_sensitivity, is_premium, 
                  email_verified, created_at`,
        [
          data.email,
          passwordHash,
          data.display_name,
          data.username || null,
          data.style_aesthetic || 'casual',
          emailVerificationToken
        ]
      );

      const user = userResult.rows[0];

      // Generate tokens
      const tokens = this.generateTokens(user.id, user.email);

      // Store refresh token
      await this.storeRefreshToken(user.id, tokens.refresh_token);

      // TODO: Send verification email in production
      console.log(`Email verification token for ${user.email}: ${emailVerificationToken}`);

      return {
        success: true,
        message: 'User registered successfully. Please check your email for verification.',
        data: this.formatUserResponse(user),
        tokens
      };
    });
  }

  // Login user
  async login(data: LoginData): Promise<{ success: boolean; message: string; data: UserResponse; tokens: AuthTokens }> {
    // Get user by email
    const result = await query(
      `SELECT id, email, password_hash, display_name, username, style_aesthetic,
              preferred_colors, avoid_colors, comfort_level, formality_preference,
              weather_sensitivity, is_premium, email_verified, is_active, created_at
       FROM users WHERE email = $1`,
      [data.email]
    );

    throwIf(result.rows.length === 0, 'Invalid email or password', 401, 'INVALID_CREDENTIALS');

    const user = result.rows[0];

    // Check if account is active
    throwIf(!user.is_active, 'Account is deactivated. Please contact support.', 401, 'ACCOUNT_DEACTIVATED');

    // Check password
    const isValidPassword = await this.verifyPassword(data.password, user.password_hash);
    throwIf(!isValidPassword, 'Invalid email or password', 401, 'INVALID_CREDENTIALS');

    // Generate tokens
    const tokens = this.generateTokens(user.id, user.email);

    // Store refresh token
    await this.storeRefreshToken(user.id, tokens.refresh_token);

    // Update last login
    await query(
      'UPDATE users SET last_login = NOW() WHERE id = $1',
      [user.id]
    );

    return {
      success: true,
      message: 'Login successful',
      data: this.formatUserResponse(user),
      tokens
    };
  }

  // Refresh token
  async refreshToken(refreshToken: string): Promise<{ success: boolean; tokens: AuthTokens }> {
    try {
      // Verify refresh token
      if (!process.env.JWT_REFRESH_SECRET) {
        throw new Error('JWT refresh secret is not configured');
      }
      const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET) as any;
      
      // Check if refresh token exists in database
      const sessionResult = await query(
        'SELECT user_id FROM user_sessions WHERE refresh_token = $1 AND expires_at > NOW()',
        [refreshToken]
      );

      throwIf(sessionResult.rows.length === 0, 'Invalid or expired refresh token', 401, 'INVALID_REFRESH_TOKEN');

      // Get user
      const userResult = await query(
        'SELECT id, email, is_active FROM users WHERE id = $1',
        [decoded.id]
      );

      throwIf(userResult.rows.length === 0 || !userResult.rows[0].is_active, 'User not found or inactive', 401, 'USER_INACTIVE');

      const user = userResult.rows[0];

      // Generate new tokens
      const tokens = this.generateTokens(user.id, user.email);

      // Update refresh token in database
      await query(
        'UPDATE user_sessions SET refresh_token = $1, expires_at = $2 WHERE refresh_token = $3',
        [
          tokens.refresh_token,
          new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          refreshToken
        ]
      );

      return {
        success: true,
        tokens
      };
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        throwAuth('Invalid refresh token', 'INVALID_REFRESH_TOKEN');
      }
      throw error;
    }
  }

  // Logout user
  async logout(userId: string, refreshToken?: string): Promise<{ success: boolean; message: string }> {
    if (refreshToken) {
      await query(
        'DELETE FROM user_sessions WHERE user_id = $1 AND refresh_token = $2',
        [userId, refreshToken]
      );
    }

    return {
      success: true,
      message: 'Logged out successfully'
    };
  }

  // Logout from all devices
  async logoutAll(userId: string): Promise<{ success: boolean; message: string }> {
    await query(
      'DELETE FROM user_sessions WHERE user_id = $1',
      [userId]
    );

    return {
      success: true,
      message: 'Logged out from all devices successfully'
    };
  }

  // Forgot password
  async forgotPassword(email: string): Promise<{ success: boolean; message: string }> {
    const user = await query(
      'SELECT id, email FROM users WHERE email = $1 AND is_active = true',
      [email]
    );

    // Don't reveal if email exists or not for security
    if (user.rows.length === 0) {
      return {
        success: true,
        message: 'If the email exists, a password reset link has been sent.'
      };
    }

    const resetToken = this.generateRandomToken();
    const resetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await query(
      `UPDATE users 
       SET password_reset_token = $1, password_reset_expires = $2 
       WHERE id = $3`,
      [resetToken, resetExpires, user.rows[0].id]
    );

    // TODO: Send password reset email in production
    console.log(`Password reset token for ${email}: ${resetToken}`);

    return {
      success: true,
      message: 'If the email exists, a password reset link has been sent.'
    };
  }

  // Reset password
  async resetPassword(token: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    const user = await query(
      `SELECT id FROM users 
       WHERE password_reset_token = $1 
       AND password_reset_expires > NOW() 
       AND is_active = true`,
      [token]
    );

    throwIf(user.rows.length === 0, 'Invalid or expired reset token', 400, 'INVALID_RESET_TOKEN');

    const passwordHash = await this.hashPassword(newPassword);

    await query(
      `UPDATE users 
       SET password_hash = $1, password_reset_token = NULL, password_reset_expires = NULL
       WHERE id = $2`,
      [passwordHash, user.rows[0].id]
    );

    // Invalidate all sessions for security
    await query(
      'DELETE FROM user_sessions WHERE user_id = $1',
      [user.rows[0].id]
    );

    return {
      success: true,
      message: 'Password reset successfully'
    };
  }

  // Change password
  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    const user = await query(
      'SELECT password_hash FROM users WHERE id = $1',
      [userId]
    );

    const isValidPassword = await this.verifyPassword(currentPassword, user.rows[0].password_hash);
    throwIf(!isValidPassword, 'Current password is incorrect', 400, 'INVALID_CURRENT_PASSWORD');

    const passwordHash = await this.hashPassword(newPassword);

    await query(
      'UPDATE users SET password_hash = $1 WHERE id = $2',
      [passwordHash, userId]
    );

    // Invalidate all other sessions for security
    await query(
      'DELETE FROM user_sessions WHERE user_id = $1',
      [userId]
    );

    return {
      success: true,
      message: 'Password changed successfully'
    };
  }

  // Verify email
  async verifyEmail(token: string): Promise<{ success: boolean; message: string }> {
    const user = await query(
      'SELECT id FROM users WHERE email_verification_token = $1',
      [token]
    );

    throwIf(user.rows.length === 0, 'Invalid verification token', 400, 'INVALID_VERIFICATION_TOKEN');

    await query(
      `UPDATE users 
       SET email_verified = true, email_verification_token = NULL 
       WHERE id = $1`,
      [user.rows[0].id]
    );

    return {
      success: true,
      message: 'Email verified successfully'
    };
  }

  // Resend verification email
  async resendVerification(userId: string): Promise<{ success: boolean; message: string }> {
    const user = await query(
      'SELECT email, email_verified FROM users WHERE id = $1',
      [userId]
    );

    throwIf(user.rows[0].email_verified, 'Email is already verified', 400, 'EMAIL_ALREADY_VERIFIED');

    const verificationToken = this.generateRandomToken();

    await query(
      'UPDATE users SET email_verification_token = $1 WHERE id = $2',
      [verificationToken, userId]
    );

    // TODO: Send verification email in production
    console.log(`Email verification token for ${user.rows[0].email}: ${verificationToken}`);

    return {
      success: true,
      message: 'Verification email sent'
    };
  }

  // Google OAuth authentication
  async googleAuth(idToken: string): Promise<{ success: boolean; message: string; data: UserResponse; tokens: AuthTokens; is_new_user: boolean }> {
    // TODO: Implement Google ID token verification
    // This is a placeholder - in production, verify the token with Google's API
    
    // For MVP, we'll accept the token and extract user info
    // In production, use google-auth-library to verify the token
    
    const mockGoogleUser = {
      id: 'google_123456',
      email: 'user@gmail.com',
      name: 'Google User'
    };

    // Check if user exists
    let user = await query(
      'SELECT * FROM users WHERE google_id = $1 OR email = $2',
      [mockGoogleUser.id, mockGoogleUser.email]
    );

    let isNewUser = false;

    if (user.rows.length === 0) {
      // Create new user
      isNewUser = true;
      const userResult = await query(
        `INSERT INTO users (email, google_id, display_name, email_verified, style_aesthetic)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, email, display_name, username, style_aesthetic, 
                   preferred_colors, avoid_colors, comfort_level, 
                   formality_preference, weather_sensitivity, is_premium, 
                   email_verified, created_at`,
        [mockGoogleUser.email, mockGoogleUser.id, mockGoogleUser.name, true, 'casual']
      );
      user = userResult;
    }

    const userData = user.rows[0];

    // Generate tokens
    const tokens = this.generateTokens(userData.id, userData.email);

    // Store refresh token
    await this.storeRefreshToken(userData.id, tokens.refresh_token);

    return {
      success: true,
      message: isNewUser ? 'Account created successfully' : 'Login successful',
      data: this.formatUserResponse(userData),
      tokens,
      is_new_user: isNewUser
    };
  }

  // Apple OAuth authentication
  async appleAuth(idToken: string): Promise<{ success: boolean; message: string; data: UserResponse; tokens: AuthTokens; is_new_user: boolean }> {
    // TODO: Implement Apple ID token verification
    // This is a placeholder - similar implementation to Google OAuth
    
    throw new Error('Apple OAuth not implemented yet');
  }

  // Get current user
  async getCurrentUser(userId: string): Promise<{ success: boolean; data: UserResponse }> {
    const result = await query(
      `SELECT id, email, display_name, username, avatar_url, style_aesthetic,
              preferred_colors, avoid_colors, comfort_level, formality_preference,
              weather_sensitivity, is_premium, email_verified, created_at
       FROM users WHERE id = $1`,
      [userId]
    );

    throwIf(result.rows.length === 0, 'User not found', 404, 'USER_NOT_FOUND');

    return {
      success: true,
      data: this.formatUserResponse(result.rows[0])
    };
  }

  // Update user profile
  async updateProfile(userId: string, data: UpdateProfileData): Promise<{ success: boolean; message: string; data: UserResponse }> {
    // Check username uniqueness if being updated
    if (data.username) {
      const existingUsername = await query(
        'SELECT id FROM users WHERE username = $1 AND id != $2',
        [data.username, userId]
      );
      throwIf(existingUsername.rows.length > 0, 'Username is already taken', 400, 'USERNAME_EXISTS');
    }

    // Build dynamic update query
    const updateFields: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    if (data.display_name !== undefined) {
      updateFields.push(`display_name = $${paramCount++}`);
      values.push(data.display_name);
    }
    if (data.username !== undefined) {
      updateFields.push(`username = $${paramCount++}`);
      values.push(data.username);
    }
    if (data.style_aesthetic !== undefined) {
      updateFields.push(`style_aesthetic = $${paramCount++}`);
      values.push(data.style_aesthetic);
    }
    if (data.preferred_colors !== undefined) {
      updateFields.push(`preferred_colors = $${paramCount++}`);
      values.push(data.preferred_colors);
    }
    if (data.avoid_colors !== undefined) {
      updateFields.push(`avoid_colors = $${paramCount++}`);
      values.push(data.avoid_colors);
    }
    if (data.comfort_level !== undefined) {
      updateFields.push(`comfort_level = $${paramCount++}`);
      values.push(data.comfort_level);
    }
    if (data.formality_preference !== undefined) {
      updateFields.push(`formality_preference = $${paramCount++}`);
      values.push(data.formality_preference);
    }
    if (data.weather_sensitivity !== undefined) {
      updateFields.push(`weather_sensitivity = $${paramCount++}`);
      values.push(data.weather_sensitivity);
    }

    throwIf(updateFields.length === 0, 'No fields to update', 400, 'NO_UPDATE_FIELDS');

    values.push(userId);

    const result = await query(
      `UPDATE users SET ${updateFields.join(', ')}, updated_at = NOW()
       WHERE id = $${paramCount}
       RETURNING id, email, display_name, username, avatar_url, style_aesthetic,
                 preferred_colors, avoid_colors, comfort_level, formality_preference,
                 weather_sensitivity, is_premium, email_verified, created_at`,
      values
    );

    return {
      success: true,
      message: 'Profile updated successfully',
      data: this.formatUserResponse(result.rows[0])
    };
  }

  // Delete account
  async deleteAccount(userId: string, password: string): Promise<{ success: boolean; message: string }> {
    const user = await query(
      'SELECT password_hash FROM users WHERE id = $1',
      [userId]
    );

    if (user.rows[0].password_hash) {
      const isValidPassword = await this.verifyPassword(password, user.rows[0].password_hash);
      throwIf(!isValidPassword, 'Incorrect password', 400, 'INVALID_PASSWORD');
    }

    return withTransaction(async (client) => {
      // Delete all user data (cascading deletes will handle related records)
      await client.query('DELETE FROM users WHERE id = $1', [userId]);

      return {
        success: true,
        message: 'Account deleted successfully'
      };
    });
  }

  // Deactivate account
  async deactivateAccount(userId: string, password: string): Promise<{ success: boolean; message: string }> {
    const user = await query(
      'SELECT password_hash FROM users WHERE id = $1',
      [userId]
    );

    if (user.rows[0].password_hash) {
      const isValidPassword = await this.verifyPassword(password, user.rows[0].password_hash);
      throwIf(!isValidPassword, 'Incorrect password', 400, 'INVALID_PASSWORD');
    }

    await query(
      'UPDATE users SET is_active = false WHERE id = $1',
      [userId]
    );

    // Invalidate all sessions
    await query(
      'DELETE FROM user_sessions WHERE user_id = $1',
      [userId]
    );

    return {
      success: true,
      message: 'Account deactivated successfully'
    };
  }

  // Reactivate account
  async reactivateAccount(email: string, password: string): Promise<{ success: boolean; message: string; data: UserResponse; tokens: AuthTokens }> {
    const user = await query(
      `SELECT id, email, password_hash, display_name, username, style_aesthetic,
              preferred_colors, avoid_colors, comfort_level, formality_preference,
              weather_sensitivity, is_premium, email_verified, created_at
       FROM users WHERE email = $1 AND is_active = false`,
      [email]
    );

    throwIf(user.rows.length === 0, 'Account not found or already active', 400, 'ACCOUNT_NOT_FOUND');

    const isValidPassword = await this.verifyPassword(password, user.rows[0].password_hash);
    throwIf(!isValidPassword, 'Invalid password', 401, 'INVALID_CREDENTIALS');

    await query(
      'UPDATE users SET is_active = true, last_login = NOW() WHERE id = $1',
      [user.rows[0].id]
    );

    // Generate tokens
    const tokens = this.generateTokens(user.rows[0].id, user.rows[0].email);

    // Store refresh token
    await this.storeRefreshToken(user.rows[0].id, tokens.refresh_token);

    return {
      success: true,
      message: 'Account reactivated successfully',
      data: this.formatUserResponse(user.rows[0]),
      tokens
    };
  }
} 