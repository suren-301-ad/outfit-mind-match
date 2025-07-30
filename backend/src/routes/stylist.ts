import express from 'express';
import { body, query as queryValidator, validationResult } from 'express-validator';
import { asyncHandler, ValidationError, formatValidationErrors } from '../middleware/errorHandler';
import { StylistController } from '../controllers/StylistController';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();
const stylistController = new StylistController();

// Validation middleware
const validateMessage = [
  body('message')
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Message must be between 1 and 1000 characters'),
  body('sessionId')
    .optional()
    .isString()
    .withMessage('Session ID must be a string')
];

const validateOutfitRequest = [
  body('occasion')
    .optional()
    .isIn(['casual', 'business', 'formal', 'athletic', 'evening', 'weekend'])
    .withMessage('Invalid occasion type')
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
// AI STYLIST CHAT ROUTES
// =============================================

/**
 * @route   POST /api/stylist/message
 * @desc    Send a message to the AI stylist
 * @access  Private
 */
router.post('/message',
  authenticateToken,
  validateMessage,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const { message, sessionId } = req.body;
    const result = await stylistController.sendMessage(req.user!.id, message, sessionId);
    res.json(result);
  })
);

/**
 * @route   GET /api/stylist/sessions
 * @desc    Get user's stylist chat sessions
 * @access  Private
 */
router.get('/sessions',
  authenticateToken,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await stylistController.getUserSessions(req.user!.id);
    res.json(result);
  })
);

/**
 * @route   GET /api/stylist/sessions/:sessionId
 * @desc    Get a specific stylist session with messages
 * @access  Private
 */
router.get('/sessions/:sessionId',
  authenticateToken,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await stylistController.getSession(req.user!.id, req.params.sessionId);
    res.json(result);
  })
);

/**
 * @route   DELETE /api/stylist/sessions/:sessionId
 * @desc    Delete a stylist session
 * @access  Private
 */
router.delete('/sessions/:sessionId',
  authenticateToken,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await stylistController.deleteSession(req.user!.id, req.params.sessionId);
    res.json(result);
  })
);

/**
 * @route   POST /api/stylist/outfit-suggestions
 * @desc    Generate outfit suggestions based on user's wardrobe and preferences
 * @access  Private
 */
router.post('/outfit-suggestions',
  authenticateToken,
  validateOutfitRequest,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const { occasion } = req.body;
    const result = await stylistController.generateOutfitSuggestions(req.user!.id, occasion);
    res.json(result);
  })
);

/**
 * @route   POST /api/stylist/analyze-preferences
 * @desc    Analyze user's style preferences from conversation
 * @access  Private
 */
router.post('/analyze-preferences',
  authenticateToken,
  body('sessionId')
    .notEmpty()
    .withMessage('Session ID is required'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const { sessionId } = req.body;
    const result = await stylistController.analyzeStylePreferences(req.user!.id, sessionId);
    res.json(result);
  })
);

/**
 * @route   GET /api/stylist/stats
 * @desc    Get stylist chat statistics
 * @access  Private
 */
router.get('/stats',
  authenticateToken,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await stylistController.getStylistStats(req.user!.id);
    res.json(result);
  })
);

/**
 * @route   POST /api/stylist/quick-advice
 * @desc    Get quick style advice without starting a session
 * @access  Private
 */
router.post('/quick-advice',
  authenticateToken,
  body('question')
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('Question must be between 1 and 500 characters'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const { question } = req.body;
    
    const result = await stylistController.getQuickAdvice(req.user!.id, question);
    res.json(result);
  })
);

/**
 * @route   GET /api/stylist/trending-topics
 * @desc    Get trending fashion topics for conversation starters
 * @access  Private
 */
router.get('/trending-topics',
  authenticateToken,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await stylistController.getTrendingTopics();
    res.json(result);
  })
);

/**
 * @route   POST /api/stylist/style-quiz
 * @desc    Start a style quiz to determine user preferences
 * @access  Private
 */
router.post('/style-quiz',
  authenticateToken,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    // This would start an interactive style quiz
    const quizQuestions = [
      {
        id: 1,
        question: "What's your preferred style aesthetic?",
        options: ["Minimalist", "Streetwear", "Old Money", "Vintage", "Casual", "Formal"],
        type: "single_choice"
      },
      {
        id: 2,
        question: "What colors do you gravitate towards?",
        options: ["Neutrals (black, white, gray)", "Bold colors", "Pastels", "Earth tones", "Bright colors"],
        type: "multiple_choice"
      },
      {
        id: 3,
        question: "How do you typically dress for work?",
        options: ["Business formal", "Business casual", "Smart casual", "Creative casual", "Uniform"],
        type: "single_choice"
      }
    ];

    res.json({
      success: true,
      message: 'Style quiz started',
      quiz: {
        id: `quiz_${Date.now()}`,
        questions: quizQuestions,
        currentQuestion: 0
      }
    });
  })
);

/**
 * @route   POST /api/stylist/quiz-answer
 * @desc    Submit an answer to the style quiz
 * @access  Private
 */
router.post('/quiz-answer',
  authenticateToken,
  body('quizId')
    .notEmpty()
    .withMessage('Quiz ID is required'),
  body('questionId')
    .isInt()
    .withMessage('Question ID must be a number'),
  body('answer')
    .notEmpty()
    .withMessage('Answer is required'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const { quizId, questionId, answer } = req.body;
    
    // This would process the quiz answer and provide feedback
    res.json({
      success: true,
      message: 'Answer submitted successfully',
      feedback: 'Great choice! This helps us understand your style preferences better.',
      nextQuestion: questionId + 1
    });
  })
);

/**
 * @route   GET /api/stylist/trending-topics
 * @desc    Get trending style topics and tips
 * @access  Private
 */
router.get('/trending-topics',
  authenticateToken,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const trendingTopics = [
      {
        id: 1,
        title: "Sustainable Fashion",
        description: "How to build an eco-friendly wardrobe",
        category: "lifestyle",
        popularity: 95
      },
      {
        id: 2,
        title: "Capsule Wardrobe",
        description: "Create a versatile 30-piece collection",
        category: "organization",
        popularity: 88
      },
      {
        id: 3,
        title: "Color Theory",
        description: "Understanding which colors work for you",
        category: "education",
        popularity: 82
      },
      {
        id: 4,
        title: "Seasonal Transitions",
        description: "How to layer for changing weather",
        category: "seasonal",
        popularity: 78
      }
    ];

    res.json({
      success: true,
      topics: trendingTopics
    });
  })
);

/**
 * @route   POST /api/stylist/feedback
 * @desc    Submit feedback about the AI stylist
 * @access  Private
 */
router.post('/feedback',
  authenticateToken,
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5'),
  body('feedback')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Feedback must be less than 1000 characters'),
  body('sessionId')
    .optional()
    .isString()
    .withMessage('Session ID must be a string'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const { rating, feedback, sessionId } = req.body;
    
    // This would save the feedback to the database
    res.json({
      success: true,
      message: 'Feedback submitted successfully',
      rating,
      feedback
    });
  })
);

export default router; 