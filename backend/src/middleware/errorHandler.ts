import { Request, Response, NextFunction } from 'express';

// Custom error class
export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;
  public code?: string;
  public details?: any;

  constructor(
    message: string, 
    statusCode: number = 500, 
    code?: string, 
    details?: any
  ) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    this.code = code;
    this.details = details;

    Error.captureStackTrace(this, this.constructor);
  }
}

// Validation error class
export class ValidationError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 400, 'VALIDATION_ERROR', details);
  }
}

// Database error class
export class DatabaseError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 500, 'DATABASE_ERROR', details);
  }
}

// Authentication error class
export class AuthenticationError extends AppError {
  constructor(message: string, code?: string) {
    super(message, 401, code || 'AUTH_ERROR');
  }
}

// Authorization error class
export class AuthorizationError extends AppError {
  constructor(message: string, code?: string) {
    super(message, 403, code || 'AUTHORIZATION_ERROR');
  }
}

// Not found error class
export class NotFoundError extends AppError {
  constructor(message: string = 'Resource not found') {
    super(message, 404, 'NOT_FOUND');
  }
}

// External API error class
export class ExternalAPIError extends AppError {
  constructor(message: string, service: string, details?: any) {
    super(message, 502, 'EXTERNAL_API_ERROR', { service, ...details });
  }
}

// Helper function to determine if error is operational
const isOperationalError = (error: Error): boolean => {
  if (error instanceof AppError) {
    return error.isOperational;
  }
  return false;
};

// Helper function to handle different error types
const handleSpecificErrors = (error: any): AppError => {
  // PostgreSQL errors
  if (error.code) {
    switch (error.code) {
      case '23505': // Unique constraint violation
        return new ValidationError(
          'A record with this information already exists',
          { field: error.detail }
        );
      case '23503': // Foreign key constraint violation
        return new ValidationError(
          'Referenced resource does not exist',
          { constraint: error.constraint }
        );
      case '23502': // Not null constraint violation
        return new ValidationError(
          'Required field is missing',
          { field: error.column }
        );
      case '22001': // String data too long
        return new ValidationError(
          'Input data is too long',
          { field: error.column }
        );
      case '08006': // Connection failure
      case '08001': // Unable to connect
        return new DatabaseError('Database connection failed');
      case '57014': // Query canceled
        return new DatabaseError('Database query timeout');
      default:
        return new DatabaseError(
          `Database error: ${error instanceof Error ? error.message : 'Unknown database error'}`,
          { code: error.code }
        );
    }
  }

  // JWT errors
  if (error.name === 'JsonWebTokenError') {
    return new AuthenticationError('Invalid token', 'INVALID_TOKEN');
  }
  if (error.name === 'TokenExpiredError') {
    return new AuthenticationError('Token expired', 'TOKEN_EXPIRED');
  }

  // Multer errors (file upload)
  if (error.code === 'LIMIT_FILE_SIZE') {
    return new ValidationError(
      'File size too large',
      { maxSize: error.limit }
    );
  }
  if (error.code === 'LIMIT_UNEXPECTED_FILE') {
    return new ValidationError('Unexpected file field');
  }

  // Validation errors from express-validator
  if (error.name === 'ValidationError') {
    return new ValidationError(error instanceof Error ? error.message : 'Validation error', error.details);
  }

  // Default to generic app error
  return new AppError(
    error instanceof Error ? error.message : 'Internal server error',
    error.statusCode || 500,
    error.code || 'INTERNAL_ERROR'
  );
};

// Main error handling middleware
export const errorHandler = (
  error: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Log error details
  console.error('Error occurred:', {
    message: error instanceof Error ? error.message : 'Unknown error',
    stack: error instanceof Error ? error.stack : undefined,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    userId: req.user?.id,
    timestamp: new Date().toISOString()
  });

  // Handle specific error types
  let appError: AppError;
  if (error instanceof AppError) {
    appError = error;
  } else {
    appError = handleSpecificErrors(error);
  }

  // Prepare error response
  const errorResponse: any = {
    success: false,
    message: appError.message,
    code: appError.code,
    timestamp: new Date().toISOString()
  };

  // Add error details in development
  if (process.env.NODE_ENV === 'development') {
    errorResponse.details = appError.details;
    errorResponse.stack = appError.stack;
  }

  // Add request ID for tracking (if available)
  if (req.headers['x-request-id']) {
    errorResponse.requestId = req.headers['x-request-id'];
  }

  // Send error response
  res.status(appError.statusCode).json(errorResponse);

  // For non-operational errors in production, exit process
  if (!isOperationalError(appError) && process.env.NODE_ENV === 'production') {
    console.error('Non-operational error - shutting down server');
    process.exit(1);
  }
};

// Async error wrapper
export const asyncHandler = (
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// 404 handler
export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
    code: 'ROUTE_NOT_FOUND',
    method: req.method,
    timestamp: new Date().toISOString()
  });
};

// Validation error formatter for express-validator
export const formatValidationErrors = (errors: any[]): any => {
  const formattedErrors: any = {};
  
  errors.forEach((error) => {
    const field = error.param || error.path;
    if (!formattedErrors[field]) {
      formattedErrors[field] = [];
    }
    formattedErrors[field].push({
      message: error.msg,
      value: error.value,
      location: error.location
    });
  });

  return formattedErrors;
};

// Helper to throw operational errors
export const throwIf = (
  condition: boolean, 
  message: string, 
  statusCode: number = 400,
  code?: string
): void => {
  if (condition) {
    throw new AppError(message, statusCode, code);
  }
};

// Helper to throw not found errors
export const throwNotFound = (message: string = 'Resource not found'): void => {
  throw new NotFoundError(message);
};

// Helper to throw validation errors
export const throwValidation = (message: string, details?: any): void => {
  throw new ValidationError(message, details);
};

// Helper to throw auth errors
export const throwAuth = (message: string, code?: string): void => {
  throw new AuthenticationError(message, code);
};

// Helper to throw authorization errors
export const throwForbidden = (message: string, code?: string): void => {
  throw new AuthorizationError(message, code);
}; 