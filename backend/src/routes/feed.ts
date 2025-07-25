import express from 'express';
import multer from 'multer';
import { body, query as queryValidator, validationResult } from 'express-validator';
import { asyncHandler, ValidationError, formatValidationErrors } from '../middleware/errorHandler';
import { FeedController } from '../controllers/FeedController';

const router = express.Router();
const feedController = new FeedController();

// Configure multer for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/posts/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  }
});

const upload = multer({ 
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760'), // 10MB
    files: 1
  }
});

// Validation middleware
const validatePost = [
  body('description')
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Description must be between 1 and 1000 characters'),
  body('clothing_item_ids')
    .optional()
    .isArray()
    .withMessage('Clothing item IDs must be an array'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array'),
  body('occasion')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Occasion must be less than 100 characters'),
  body('location')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Location must be less than 100 characters'),
  body('is_public')
    .optional()
    .isBoolean()
    .withMessage('Is public must be a boolean')
];

const validateComment = [
  body('content')
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('Comment content must be between 1 and 500 characters'),
  body('parent_comment_id')
    .optional()
    .isUUID()
    .withMessage('Parent comment ID must be a valid UUID')
];

const validateFeedQuery = [
  queryValidator('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),
  queryValidator('offset')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Offset must be non-negative'),
  queryValidator('filter')
    .optional()
    .isIn(['all', 'following', 'featured'])
    .withMessage('Invalid filter option'),
  queryValidator('sort')
    .optional()
    .isIn(['recent', 'popular', 'trending'])
    .withMessage('Invalid sort option')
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
// FEED ROUTES
// =============================================

/**
 * @route   GET /api/feed
 * @desc    Get feed posts with filtering and pagination
 * @access  Private
 */
router.get('/',
  validateFeedQuery,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await feedController.getFeedPosts((req as any).user.id, req.query);
    res.json(result);
  })
);

/**
 * @route   GET /api/feed/trending
 * @desc    Get trending posts
 * @access  Private
 */
router.get('/trending',
  queryValidator('limit')
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage('Limit must be between 1 and 20'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await feedController.getTrendingPosts(req.query);
    res.json(result);
  })
);

/**
 * @route   GET /api/feed/featured
 * @desc    Get featured posts
 * @access  Private
 */
router.get('/featured',
  queryValidator('limit')
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage('Limit must be between 1 and 20'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await feedController.getFeaturedPosts(req.query);
    res.json(result);
  })
);

// =============================================
// POST MANAGEMENT
// =============================================

/**
 * @route   POST /api/feed/posts
 * @desc    Create a new post
 * @access  Private
 */
router.post('/posts',
  upload.single('image'),
  validatePost,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await feedController.createPost((req as any).user.id, req.body, req.file);
    res.status(201).json(result);
  })
);

/**
 * @route   GET /api/feed/posts/:id
 * @desc    Get specific post by ID
 * @access  Private
 */
router.get('/posts/:id',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await feedController.getPostById(req.params.id, (req as any).user.id);
    res.json(result);
  })
);

/**
 * @route   PUT /api/feed/posts/:id
 * @desc    Update a post
 * @access  Private
 */
router.put('/posts/:id',
  upload.single('image'),
  validatePost,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await feedController.updatePost((req as any).user.id, req.params.id, req.body, req.file);
    res.json(result);
  })
);

/**
 * @route   DELETE /api/feed/posts/:id
 * @desc    Delete a post
 * @access  Private
 */
router.delete('/posts/:id',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await feedController.deletePost((req as any).user.id, req.params.id);
    res.json(result);
  })
);

// =============================================
// POST INTERACTIONS
// =============================================

/**
 * @route   POST /api/feed/posts/:id/like
 * @desc    Like or unlike a post
 * @access  Private
 */
router.post('/posts/:id/like',
  body('liked')
    .isBoolean()
    .withMessage('Liked must be a boolean'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await feedController.togglePostLike((req as any).user.id, req.params.id, req.body.liked);
    res.json(result);
  })
);

/**
 * @route   POST /api/feed/posts/:id/bookmark
 * @desc    Bookmark or unbookmark a post
 * @access  Private
 */
router.post('/posts/:id/bookmark',
  body('bookmarked')
    .isBoolean()
    .withMessage('Bookmarked must be a boolean'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await feedController.togglePostBookmark((req as any).user.id, req.params.id, req.body.bookmarked);
    res.json(result);
  })
);

/**
 * @route   GET /api/feed/posts/:id/comments
 * @desc    Get comments for a post
 * @access  Private
 */
router.get('/posts/:id/comments',
  queryValidator('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),
  queryValidator('offset')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Offset must be non-negative'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await feedController.getPostComments(req.params.id, req.query);
    res.json(result);
  })
);

/**
 * @route   POST /api/feed/posts/:id/comments
 * @desc    Add a comment to a post
 * @access  Private
 */
router.post('/posts/:id/comments',
  validateComment,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await feedController.addComment((req as any).user.id, req.params.id, req.body);
    res.status(201).json(result);
  })
);

/**
 * @route   PUT /api/feed/comments/:id
 * @desc    Update a comment
 * @access  Private
 */
router.put('/comments/:id',
  body('content')
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('Comment content must be between 1 and 500 characters'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await feedController.updateComment((req as any).user.id, req.params.id, req.body.content);
    res.json(result);
  })
);

/**
 * @route   DELETE /api/feed/comments/:id
 * @desc    Delete a comment
 * @access  Private
 */
router.delete('/comments/:id',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await feedController.deleteComment((req as any).user.id, req.params.id);
    res.json(result);
  })
);

// =============================================
// USER POSTS & BOOKMARKS
// =============================================

/**
 * @route   GET /api/feed/my-posts
 * @desc    Get current user's posts
 * @access  Private
 */
router.get('/my-posts',
  validateFeedQuery,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await feedController.getUserPosts((req as any).user.id, req.query);
    res.json(result);
  })
);

/**
 * @route   GET /api/feed/bookmarks
 * @desc    Get user's bookmarked posts
 * @access  Private
 */
router.get('/bookmarks',
  validateFeedQuery,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await feedController.getUserBookmarks((req as any).user.id, req.query);
    res.json(result);
  })
);

export default router; 