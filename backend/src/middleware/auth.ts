import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { query } from '../database/connection';

// Extend Express Request interface to include user
declare global {
  namespace Express {
    interface User {
      id: string;
      email: string;
      display_name: string;
      style_aesthetic: string;
      is_premium: boolean;
      is_active: boolean;
    }
  }
}

// JWT payload interface
interface JWTPayload {
  id: string;
  email: string;
  iat: number;
  exp: number;
}

// Authenticate JWT token middleware
export const authenticateToken = async (
  req: Request, 
  res: Response, 
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      res.status(401).json({
        success: false,
        message: 'Access token is required',
        code: 'NO_TOKEN'
      });
      return;
    }

    // Verify JWT token
    if (!process.env.JWT_SECRET) {
      res.status(500).json({
        success: false,
        message: 'JWT secret is not configured',
        code: 'CONFIG_ERROR'
      });
      return;
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET) as JWTPayload;

    // Get user from database
    const result = await query(
      `SELECT id, email, display_name, style_aesthetic, is_premium, is_active, 
              email_verified, last_login
       FROM users 
       WHERE id = $1 AND is_active = true`,
      [decoded.id]
    );

    if (result.rows.length === 0) {
      res.status(401).json({
        success: false,
        message: 'Invalid token - user not found',
        code: 'USER_NOT_FOUND'
      });
      return;
    }

    const user = result.rows[0];

    // Check if user is active
    if (!user.is_active) {
      res.status(401).json({
        success: false,
        message: 'Account is deactivated',
        code: 'ACCOUNT_DEACTIVATED'
      });
      return;
    }

    // Check if email is verified (optional - can be disabled for MVP)
    if (process.env.REQUIRE_EMAIL_VERIFICATION === 'true' && !user.email_verified) {
      res.status(401).json({
        success: false,
        message: 'Please verify your email address',
        code: 'EMAIL_NOT_VERIFIED'
      });
      return;
    }

    // Update last login time
    await query(
      'UPDATE users SET last_login = NOW() WHERE id = $1',
      [user.id]
    );

    // Attach user to request
    req.user = {
      id: user.id,
      email: user.email,
      display_name: user.display_name,
      style_aesthetic: user.style_aesthetic,
      is_premium: user.is_premium,
      is_active: user.is_active
    };

    next();
  } catch (error) {
    console.error('Authentication error:', error);

    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({
        success: false,
        message: 'Invalid token',
        code: 'INVALID_TOKEN'
      });
      return;
    }

    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({
        success: false,
        message: 'Token expired',
        code: 'TOKEN_EXPIRED'
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: 'Authentication service error',
      code: 'AUTH_ERROR'
    });
  }
};

// Optional authentication (doesn't fail if no token)
export const optionalAuth = async (
  req: Request, 
  res: Response, 
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    next();
    return;
  }

  try {
    if (!process.env.JWT_SECRET) {
      next();
      return;
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET) as JWTPayload;
    
    const result = await query(
      `SELECT id, email, display_name, style_aesthetic, is_premium, is_active
       FROM users 
       WHERE id = $1 AND is_active = true`,
      [decoded.id]
    );

    if (result.rows.length > 0) {
      const user = result.rows[0];
      req.user = {
        id: user.id,
        email: user.email,
        display_name: user.display_name,
        style_aesthetic: user.style_aesthetic,
        is_premium: user.is_premium,
        is_active: user.is_active
      };
    }
  } catch (error) {
    // Silently fail for optional auth
    console.log('Optional auth failed:', error instanceof Error ? error.message : 'Unknown error');
  }

  next();
};

// Check if user is premium
export const requirePremium = (
  req: Request, 
  res: Response, 
  next: NextFunction
): void => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Authentication required',
      code: 'NO_AUTH'
    });
    return;
  }

  if (!req.user.is_premium) {
    res.status(403).json({
      success: false,
      message: 'Premium subscription required',
      code: 'PREMIUM_REQUIRED'
    });
    return;
  }

  next();
};

// Role-based access (for future admin features)
export const requireRole = (allowedRoles: string[]) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required',
        code: 'NO_AUTH'
      });
      return;
    }

    // Get user role from database
    const result = await query(
      'SELECT role FROM users WHERE id = $1',
      [req.user.id]
    );

    const userRole = result.rows[0]?.role || 'user';

    if (!allowedRoles.includes(userRole)) {
      res.status(403).json({
        success: false,
        message: 'Insufficient permissions',
        code: 'INSUFFICIENT_PERMISSIONS'
      });
      return;
    }

    next();
  };
};

// Rate limiting per user
export const userRateLimit = (maxRequests: number, windowMs: number) => {
  const requests = new Map<string, { count: number; resetTime: number }>();

  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      next();
      return;
    }

    const userId = req.user.id;
    const now = Date.now();
    const userRequests = requests.get(userId);

    if (!userRequests || now > userRequests.resetTime) {
      requests.set(userId, {
        count: 1,
        resetTime: now + windowMs
      });
      next();
      return;
    }

    if (userRequests.count >= maxRequests) {
      res.status(429).json({
        success: false,
        message: 'Too many requests, please try again later',
        code: 'RATE_LIMIT_EXCEEDED',
        retryAfter: Math.ceil((userRequests.resetTime - now) / 1000)
      });
      return;
    }

    userRequests.count++;
    next();
  };
}; 