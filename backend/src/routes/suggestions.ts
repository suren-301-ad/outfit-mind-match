import express from 'express';
import { body, query as queryValidator, validationResult } from 'express-validator';
import { asyncHandler, ValidationError, formatValidationErrors } from '../middleware/errorHandler';
import { SuggestionsController } from '../controllers/SuggestionsController';

const router = express.Router();
const suggestionsController = new SuggestionsController();

// Validation middleware
const validateRating = [
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5'),
  body('feedback')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Feedback must be less than 500 characters')
];

const validateHistoryQuery = [
  queryValidator('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  queryValidator('offset')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Offset must be non-negative'),
  queryValidator('date_from')
    .optional()
    .isISO8601()
    .withMessage('Date from must be a valid ISO date'),
  queryValidator('date_to')
    .optional()
    .isISO8601()
    .withMessage('Date to must be a valid ISO date')
];

const validateOccasionQuery = [
  queryValidator('occasion')
    .notEmpty()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Occasion is required and must be less than 100 characters'),
  body('weather_data')
    .optional()
    .isObject()
    .withMessage('Weather data must be an object')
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
// DAILY SUGGESTIONS ROUTES
// =============================================

/**
 * @route   GET /api/suggestions/daily
 * @desc    Get daily outfit suggestions for user
 * @access  Private
 */
router.get('/daily',
  queryValidator('date')
    .optional()
    .isISO8601()
    .withMessage('Date must be a valid ISO date'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await suggestionsController.getDailySuggestions(req.user!.id, req.query.date as string);
    res.json(result);
  })
);

/**
 * @route   POST /api/suggestions/daily/regenerate
 * @desc    Regenerate daily suggestions for a specific date
 * @access  Private
 */
router.post('/daily/regenerate',
  body('date')
    .optional()
    .isISO8601()
    .withMessage('Date must be a valid ISO date'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await suggestionsController.regenerateSuggestions(req.user!.id, req.body.date);
    res.json(result);
  })
);

/**
 * @route   GET /api/suggestions/:id
 * @desc    Get specific suggestion by ID
 * @access  Private
 */
router.get('/:id',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await suggestionsController.getSuggestionById(req.user!.id, req.params.id);
    res.json(result);
  })
);

/**
 * @route   POST /api/suggestions/:id/rate
 * @desc    Rate a suggestion
 * @access  Private
 */
router.post('/:id/rate',
  validateRating,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await suggestionsController.rateSuggestion(
      req.user!.id,
      req.params.id,
      req.body.rating,
      req.body.feedback
    );
    res.json(result);
  })
);

/**
 * @route   POST /api/suggestions/:id/worn
 * @desc    Mark suggestion as worn
 * @access  Private
 */
router.post('/:id/worn',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await suggestionsController.markAsWorn(req.user!.id, req.params.id);
    res.json(result);
  })
);

/**
 * @route   POST /api/suggestions/:id/like
 * @desc    Like or unlike a suggestion
 * @access  Private
 */
router.post('/:id/like',
  body('liked')
    .isBoolean()
    .withMessage('Liked must be a boolean'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await suggestionsController.markAsLiked(req.user!.id, req.params.id, req.body.liked);
    res.json(result);
  })
);

// =============================================
// SUGGESTION HISTORY & ANALYTICS
// =============================================

/**
 * @route   GET /api/suggestions/history
 * @desc    Get suggestions history with pagination
 * @access  Private
 */
router.get('/history',
  validateHistoryQuery,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await suggestionsController.getSuggestionsHistory(req.user!.id, req.query);
    res.json(result);
  })
);

/**
 * @route   GET /api/suggestions/stats
 * @desc    Get suggestion statistics
 * @access  Private
 */
router.get('/stats',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await suggestionsController.getSuggestionStats(req.user!.id);
    res.json(result);
  })
);

// =============================================
// OCCASION-BASED SUGGESTIONS
// =============================================

/**
 * @route   POST /api/suggestions/occasion
 * @desc    Get outfit suggestions for specific occasion
 * @access  Private
 */
router.post('/occasion',
  validateOccasionQuery,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await suggestionsController.getSuggestionsForOccasion(
      req.user!.id,
      req.query.occasion as string,
      req.body.weather_data
    );
    res.json(result);
  })
);

export default router; 