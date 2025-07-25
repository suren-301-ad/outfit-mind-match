import express from 'express';
import { body, validationResult } from 'express-validator';
import { asyncHandler, ValidationError, formatValidationErrors } from '../middleware/errorHandler';
import { AuthController } from '../controllers/AuthController';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();
const authController = new AuthController();

// Validation middleware
const validateRegistration = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
  body('display_name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Display name must be between 2 and 100 characters'),
  body('username')
    .optional()
    .trim()
    .isLength({ min: 3, max: 50 })
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username must be 3-50 characters and contain only letters, numbers, and underscores'),
  body('style_aesthetic')
    .optional()
    .isIn(['minimalist', 'streetwear', 'old_money', 'vintage', 'casual', 'formal'])
    .withMessage('Invalid style aesthetic')
];

const validateLogin = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
];

const validatePasswordReset = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address')
];

const validateNewPassword = [
  body('token')
    .notEmpty()
    .withMessage('Reset token is required'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character')
];

// Validation error handler
const handleValidationErrors = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formattedErrors = formatValidationErrors(errors.array());
    throw new ValidationError('Validation failed', formattedErrors);
  }
  next();
};

// =============================================
// AUTHENTICATION ROUTES
// =============================================

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user with email/password
 * @access  Public
 */
router.post('/register', 
  validateRegistration,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await authController.register(req.body);
    res.status(201).json(result);
  })
);

/**
 * @route   POST /api/auth/login
 * @desc    Login user with email/password
 * @access  Public
 */
router.post('/login',
  validateLogin,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await authController.login(req.body);
    res.json(result);
  })
);

/**
 * @route   POST /api/auth/refresh
 * @desc    Refresh access token using refresh token
 * @access  Public
 */
router.post('/refresh',
  body('refresh_token').notEmpty().withMessage('Refresh token is required'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await authController.refreshToken(req.body.refresh_token);
    res.json(result);
  })
);

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user and invalidate refresh token
 * @access  Private
 */
router.post('/logout',
  authenticateToken,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const refreshToken = req.body.refresh_token;
    const result = await authController.logout(req.user!.id, refreshToken);
    res.json(result);
  })
);

/**
 * @route   POST /api/auth/logout-all
 * @desc    Logout user from all devices
 * @access  Private
 */
router.post('/logout-all',
  authenticateToken,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await authController.logoutAll(req.user!.id);
    res.json(result);
  })
);

// =============================================
// PASSWORD RESET ROUTES
// =============================================

/**
 * @route   POST /api/auth/forgot-password
 * @desc    Send password reset email
 * @access  Public
 */
router.post('/forgot-password',
  validatePasswordReset,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await authController.forgotPassword(req.body.email);
    res.json(result);
  })
);

/**
 * @route   POST /api/auth/reset-password
 * @desc    Reset password with token
 * @access  Public
 */
router.post('/reset-password',
  validateNewPassword,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await authController.resetPassword(req.body.token, req.body.password);
    res.json(result);
  })
);

/**
 * @route   POST /api/auth/change-password
 * @desc    Change password for authenticated user
 * @access  Private
 */
router.post('/change-password',
  authenticateToken,
  body('current_password').notEmpty().withMessage('Current password is required'),
  body('new_password')
    .isLength({ min: 8 })
    .withMessage('New password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('New password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await authController.changePassword(
      req.user!.id,
      req.body.current_password,
      req.body.new_password
    );
    res.json(result);
  })
);

// =============================================
// EMAIL VERIFICATION ROUTES
// =============================================

/**
 * @route   POST /api/auth/verify-email
 * @desc    Verify user email with token
 * @access  Public
 */
router.post('/verify-email',
  body('token').notEmpty().withMessage('Verification token is required'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await authController.verifyEmail(req.body.token);
    res.json(result);
  })
);

/**
 * @route   POST /api/auth/resend-verification
 * @desc    Resend email verification
 * @access  Private
 */
router.post('/resend-verification',
  authenticateToken,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await authController.resendVerification(req.user!.id);
    res.json(result);
  })
);

// =============================================
// OAUTH ROUTES
// =============================================

/**
 * @route   POST /api/auth/google
 * @desc    Authenticate with Google OAuth token
 * @access  Public
 */
router.post('/google',
  body('id_token').notEmpty().withMessage('Google ID token is required'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await authController.googleAuth(req.body.id_token);
    res.json(result);
  })
);

/**
 * @route   POST /api/auth/apple
 * @desc    Authenticate with Apple OAuth token
 * @access  Public
 */
router.post('/apple',
  body('id_token').notEmpty().withMessage('Apple ID token is required'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await authController.appleAuth(req.body.id_token);
    res.json(result);
  })
);

// =============================================
// USER INFO ROUTES
// =============================================

/**
 * @route   GET /api/auth/me
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/me',
  authenticateToken,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await authController.getCurrentUser(req.user!.id);
    res.json(result);
  })
);

/**
 * @route   PUT /api/auth/profile
 * @desc    Update user profile
 * @access  Private
 */
router.put('/profile',
  authenticateToken,
  body('display_name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Display name must be between 2 and 100 characters'),
  body('username')
    .optional()
    .trim()
    .isLength({ min: 3, max: 50 })
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username must be 3-50 characters and contain only letters, numbers, and underscores'),
  body('style_aesthetic')
    .optional()
    .isIn(['minimalist', 'streetwear', 'old_money', 'vintage', 'casual', 'formal'])
    .withMessage('Invalid style aesthetic'),
  body('preferred_colors')
    .optional()
    .isArray()
    .withMessage('Preferred colors must be an array'),
  body('avoid_colors')
    .optional()
    .isArray()
    .withMessage('Avoid colors must be an array'),
  body('comfort_level')
    .optional()
    .isInt({ min: 1, max: 10 })
    .withMessage('Comfort level must be between 1 and 10'),
  body('formality_preference')
    .optional()
    .isIn(['casual', 'formal', 'balanced'])
    .withMessage('Invalid formality preference'),
  body('weather_sensitivity')
    .optional()
    .isBoolean()
    .withMessage('Weather sensitivity must be a boolean'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await authController.updateProfile(req.user!.id, req.body);
    res.json(result);
  })
);

/**
 * @route   DELETE /api/auth/account
 * @desc    Delete user account
 * @access  Private
 */
router.delete('/account',
  authenticateToken,
  body('password').notEmpty().withMessage('Password confirmation is required'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await authController.deleteAccount(req.user!.id, req.body.password);
    res.json(result);
  })
);

// =============================================
// ACCOUNT STATUS ROUTES
// =============================================

/**
 * @route   POST /api/auth/deactivate
 * @desc    Deactivate user account (soft delete)
 * @access  Private
 */
router.post('/deactivate',
  authenticateToken,
  body('password').notEmpty().withMessage('Password confirmation is required'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await authController.deactivateAccount(req.user!.id, req.body.password);
    res.json(result);
  })
);

/**
 * @route   POST /api/auth/reactivate
 * @desc    Reactivate deactivated account
 * @access  Public
 */
router.post('/reactivate',
  validateLogin,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await authController.reactivateAccount(req.body.email, req.body.password);
    res.json(result);
  })
);

export default router; 