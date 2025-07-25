import express from 'express';
import { body, validationResult } from 'express-validator';
import { asyncHandler, ValidationError, formatValidationErrors } from '../middleware/errorHandler';
import { UserController } from '../controllers/UserController';

const router = express.Router();
const userController = new UserController();

// Validation middleware
const validateProfileUpdate = [
  body('avatar_url')
    .optional()
    .isURL()
    .withMessage('Avatar URL must be a valid URL'),
  body('bio')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Bio must be less than 500 characters'),
  body('location')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Location must be less than 100 characters'),
  body('website')
    .optional()
    .isURL()
    .withMessage('Website must be a valid URL'),
  body('birth_date')
    .optional()
    .isISO8601()
    .withMessage('Birth date must be a valid date')
];

const validatePreferencesUpdate = [
  body('notification_preferences')
    .optional()
    .isObject()
    .withMessage('Notification preferences must be an object'),
  body('privacy_settings')
    .optional()
    .isObject()
    .withMessage('Privacy settings must be an object'),
  body('theme')
    .optional()
    .isIn(['light', 'dark', 'auto'])
    .withMessage('Invalid theme option'),
  body('language')
    .optional()
    .isLength({ min: 2, max: 5 })
    .withMessage('Language code must be 2-5 characters'),
  body('timezone')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Timezone must be less than 50 characters')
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
// USER PROFILE ROUTES
// =============================================

/**
 * @route   GET /api/user/profile
 * @desc    Get complete user profile
 * @access  Private
 */
router.get('/profile',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await userController.getUserProfile((req as any).user.id);
    res.json(result);
  })
);

/**
 * @route   PUT /api/user/profile
 * @desc    Update user profile information
 * @access  Private
 */
router.put('/profile',
  validateProfileUpdate,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await userController.updateUserProfile((req as any).user.id, req.body);
    res.json(result);
  })
);

/**
 * @route   GET /api/user/preferences
 * @desc    Get user preferences and settings
 * @access  Private
 */
router.get('/preferences',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await userController.getUserPreferences((req as any).user.id);
    res.json(result);
  })
);

/**
 * @route   PUT /api/user/preferences
 * @desc    Update user preferences and settings
 * @access  Private
 */
router.put('/preferences',
  validatePreferencesUpdate,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await userController.updateUserPreferences((req as any).user.id, req.body);
    res.json(result);
  })
);

// =============================================
// USER ACTIVITY & STATS
// =============================================

/**
 * @route   GET /api/user/activity
 * @desc    Get user activity log
 * @access  Private
 */
router.get('/activity',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = parseInt(req.query.offset as string) || 0;
    
    const result = await userController.getUserActivity((req as any).user.id, { limit, offset });
    res.json(result);
  })
);

/**
 * @route   GET /api/user/stats
 * @desc    Get user statistics and insights
 * @access  Private
 */
router.get('/stats',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await userController.getUserStats((req as any).user.id);
    res.json(result);
  })
);

// =============================================
// AVATAR & MEDIA
// =============================================

/**
 * @route   POST /api/user/avatar
 * @desc    Upload user avatar
 * @access  Private
 */
router.post('/avatar',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await userController.uploadAvatar((req as any).user.id, req.file);
    res.json(result);
  })
);

/**
 * @route   DELETE /api/user/avatar
 * @desc    Remove user avatar
 * @access  Private
 */
router.delete('/avatar',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await userController.removeAvatar((req as any).user.id);
    res.json(result);
  })
);

// =============================================
// NOTIFICATIONS
// =============================================

/**
 * @route   GET /api/user/notifications
 * @desc    Get user notifications
 * @access  Private
 */
router.get('/notifications',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = parseInt(req.query.offset as string) || 0;
    const unread_only = req.query.unread_only === 'true';
    
    const result = await userController.getNotifications((req as any).user.id, { limit, offset, unread_only });
    res.json(result);
  })
);

/**
 * @route   PUT /api/user/notifications/:id/read
 * @desc    Mark notification as read
 * @access  Private
 */
router.put('/notifications/:id/read',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await userController.markNotificationAsRead((req as any).user.id, req.params.id);
    res.json(result);
  })
);

/**
 * @route   PUT /api/user/notifications/read-all
 * @desc    Mark all notifications as read
 * @access  Private
 */
router.put('/notifications/read-all',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await userController.markAllNotificationsAsRead((req as any).user.id);
    res.json(result);
  })
);

/**
 * @route   DELETE /api/user/notifications/:id
 * @desc    Delete a notification
 * @access  Private
 */
router.delete('/notifications/:id',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await userController.deleteNotification((req as any).user.id, req.params.id);
    res.json(result);
  })
);

export default router; 