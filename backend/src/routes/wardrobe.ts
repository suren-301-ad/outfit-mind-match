import express from 'express';
import multer from 'multer';
import { body, query as queryValidator, validationResult } from 'express-validator';
import { asyncHandler, ValidationError, formatValidationErrors } from '../middleware/errorHandler';
import { WardrobeController } from '../controllers/WardrobeController';
import { userRateLimit } from '../middleware/auth';

const router = express.Router();
const wardrobeController = new WardrobeController();

// Configure multer for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/clothing/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  }
});

const fileFilter = (req: any, file: any, cb: any) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed'), false);
  }
};

const upload = multer({ 
  storage,
  fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760'), // 10MB default
    files: 1
  }
});

// Validation middleware
const validateClothingItem = [
  body('name')
    .trim()
    .isLength({ min: 1, max: 255 })
    .withMessage('Name must be between 1 and 255 characters'),
  body('category')
    .isIn(['tops', 'bottoms', 'dresses', 'outerwear', 'shoes', 'accessories', 'underwear', 'sleepwear', 'activewear', 'formal'])
    .withMessage('Invalid category'),
  body('subcategory')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Subcategory must be less than 50 characters'),
  body('brand')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Brand must be less than 100 characters'),
  body('size')
    .optional()
    .trim()
    .isLength({ max: 20 })
    .withMessage('Size must be less than 20 characters'),
  body('primary_color')
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Primary color is required and must be less than 50 characters'),
  body('secondary_colors')
    .optional()
    .isArray()
    .withMessage('Secondary colors must be an array'),
  body('pattern')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Pattern must be less than 50 characters'),
  body('material')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Material must be less than 100 characters'),
  body('style_tags')
    .isArray()
    .custom((value) => {
      if (!Array.isArray(value) || value.length === 0) {
        throw new Error('Style tags are required and must be a non-empty array');
      }
      return true;
    })
    .withMessage('Style tags are required and must be a non-empty array'),
  body('season')
    .optional()
    .isArray()
    .withMessage('Season must be an array'),
  body('weather_conditions')
    .optional()
    .isArray()
    .withMessage('Weather conditions must be an array'),
  body('care_instructions')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Care instructions must be less than 1000 characters'),
  body('washing_temperature')
    .optional()
    .isInt({ min: 0, max: 100 })
    .withMessage('Washing temperature must be between 0 and 100'),
  body('dry_clean_only')
    .optional()
    .isBoolean()
    .withMessage('Dry clean only must be a boolean'),
  body('purchase_date')
    .optional()
    .isISO8601()
    .toDate()
    .withMessage('Purchase date must be a valid date'),
  body('price')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number')
];

const validateSearch = [
  queryValidator('q')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Search query must be between 1 and 100 characters'),
  queryValidator('category')
    .optional()
    .isIn(['tops', 'bottoms', 'dresses', 'outerwear', 'shoes', 'accessories', 'underwear', 'sleepwear', 'activewear', 'formal'])
    .withMessage('Invalid category'),
  queryValidator('color')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Color must be between 1 and 50 characters'),
  queryValidator('style_tags')
    .optional()
    .custom((value) => {
      if (typeof value === 'string') {
        return value.split(',').every(tag => tag.trim().length > 0);
      }
      return Array.isArray(value);
    })
    .withMessage('Style tags must be a comma-separated string or array'),
  queryValidator('season')
    .optional()
    .isIn(['spring', 'summer', 'fall', 'winter'])
    .withMessage('Invalid season'),
  queryValidator('weather')
    .optional()
    .isIn(['sunny', 'cloudy', 'rainy', 'snowy'])
    .withMessage('Invalid weather condition'),
  queryValidator('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  queryValidator('offset')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Offset must be a non-negative integer'),
  queryValidator('sort_by')
    .optional()
    .isIn(['created_at', 'name', 'category', 'last_worn', 'wear_count'])
    .withMessage('Invalid sort field'),
  queryValidator('sort_order')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc')
];

// Parse JSON strings back to arrays for FormData
const parseFormDataArrays = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const arrayFields = ['style_tags', 'secondary_colors', 'season', 'weather_conditions'];
  
  arrayFields.forEach(field => {
    if (req.body[field] && typeof req.body[field] === 'string') {
      try {
        req.body[field] = JSON.parse(req.body[field]);
      } catch (error) {
        // If parsing fails, keep as string - validation will handle it
        console.warn(`Failed to parse ${field} as JSON:`, req.body[field]);
      }
    }
  });
  
  next();
};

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
// CLOTHING ITEM ROUTES
// =============================================

/**
 * @route   GET /api/wardrobe
 * @desc    Get user's clothing items with filtering and pagination
 * @access  Private
 */
router.get('/',
  validateSearch,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await wardrobeController.getClothingItems(req.user!.id, req.query);
    res.json(result);
  })
);

/**
 * @route   GET /api/wardrobe/stats
 * @desc    Get wardrobe statistics
 * @access  Private
 */
router.get('/stats',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await wardrobeController.getWardrobeStats(req.user!.id);
    res.json(result);
  })
);

/**
 * @route   GET /api/wardrobe/categories
 * @desc    Get clothing categories with counts
 * @access  Private
 */
router.get('/categories',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await wardrobeController.getCategories(req.user!.id);
    res.json(result);
  })
);

/**
 * @route   GET /api/wardrobe/colors
 * @desc    Get color palette from user's wardrobe
 * @access  Private
 */
router.get('/colors',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await wardrobeController.getColorPalette(req.user!.id);
    res.json(result);
  })
);

/**
 * @route   GET /api/wardrobe/unworn
 * @desc    Get items that haven't been worn recently
 * @access  Private
 */
router.get('/unworn',
  queryValidator('days')
    .optional()
    .isInt({ min: 1, max: 365 })
    .withMessage('Days must be between 1 and 365'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const days = parseInt(req.query.days as string) || 30;
    const result = await wardrobeController.getUnwornItems(req.user!.id, days);
    res.json(result);
  })
);

/**
 * @route   GET /api/wardrobe/:id
 * @desc    Get specific clothing item
 * @access  Private
 */
router.get('/:id',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await wardrobeController.getClothingItemById(req.user!.id, req.params.id);
    res.json(result);
  })
);

/**
 * @route   POST /api/wardrobe
 * @desc    Add new clothing item
 * @access  Private
 */
router.post('/',
  userRateLimit(10, 15 * 60 * 1000), // 10 uploads per 15 minutes
  upload.single('image'),
  parseFormDataArrays,
  validateClothingItem,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await wardrobeController.addClothingItem(req.user!.id, req.body, req.file);
    res.status(201).json(result);
  })
);

/**
 * @route   PUT /api/wardrobe/:id
 * @desc    Update clothing item
 * @access  Private
 */
router.put('/:id',
  upload.single('image'),
  parseFormDataArrays,
  validateClothingItem,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await wardrobeController.updateClothingItem(req.user!.id, req.params.id, req.body, req.file);
    res.json(result);
  })
);

/**
 * @route   PATCH /api/wardrobe/:id
 * @desc    Partially update clothing item
 * @access  Private
 */
router.patch('/:id',
  body('name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 255 })
    .withMessage('Name must be between 1 and 255 characters'),
  body('category')
    .optional()
    .isIn(['tops', 'bottoms', 'dresses', 'outerwear', 'shoes', 'accessories', 'underwear', 'sleepwear', 'activewear', 'formal'])
    .withMessage('Invalid category'),
  body('primary_color')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Primary color must be between 1 and 50 characters'),
  body('style_tags')
    .optional()
    .isArray()
    .withMessage('Style tags must be an array'),
  body('is_favorite')
    .optional()
    .isBoolean()
    .withMessage('Is favorite must be a boolean'),
  body('condition')
    .optional()
    .isIn(['excellent', 'good', 'fair', 'poor'])
    .withMessage('Invalid condition'),
  body('is_archived')
    .optional()
    .isBoolean()
    .withMessage('Is archived must be a boolean'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await wardrobeController.partialUpdateClothingItem(req.user!.id, req.params.id, req.body);
    res.json(result);
  })
);

/**
 * @route   DELETE /api/wardrobe/:id
 * @desc    Delete clothing item
 * @access  Private
 */
router.delete('/:id',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await wardrobeController.deleteClothingItem(req.user!.id, req.params.id);
    res.json(result);
  })
);

// =============================================
// WEAR TRACKING ROUTES
// =============================================

/**
 * @route   POST /api/wardrobe/:id/wear
 * @desc    Log wearing a clothing item
 * @access  Private
 */
router.post('/:id/wear',
  body('date_worn')
    .optional()
    .isISO8601()
    .toDate()
    .withMessage('Date worn must be a valid date'),
  body('occasion')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Occasion must be less than 100 characters'),
  body('weather_data')
    .optional()
    .isObject()
    .withMessage('Weather data must be an object'),
  body('rating')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5'),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes must be less than 500 characters'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await wardrobeController.logWear(req.user!.id, req.params.id, req.body);
    res.json(result);
  })
);

/**
 * @route   GET /api/wardrobe/:id/wear-history
 * @desc    Get wear history for a clothing item
 * @access  Private
 */
router.get('/:id/wear-history',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await wardrobeController.getWearHistory(req.user!.id, req.params.id);
    res.json(result);
  })
);

// =============================================
// BULK OPERATIONS
// =============================================

/**
 * @route   POST /api/wardrobe/bulk/favorite
 * @desc    Bulk favorite/unfavorite items
 * @access  Private
 */
router.post('/bulk/favorite',
  body('item_ids')
    .isArray({ min: 1 })
    .withMessage('Item IDs array is required'),
  body('is_favorite')
    .isBoolean()
    .withMessage('Is favorite must be a boolean'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await wardrobeController.bulkUpdateFavorites(req.user!.id, req.body.item_ids, req.body.is_favorite);
    res.json(result);
  })
);

/**
 * @route   POST /api/wardrobe/bulk/archive
 * @desc    Bulk archive/unarchive items
 * @access  Private
 */
router.post('/bulk/archive',
  body('item_ids')
    .isArray({ min: 1 })
    .withMessage('Item IDs array is required'),
  body('is_archived')
    .isBoolean()
    .withMessage('Is archived must be a boolean'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await wardrobeController.bulkArchive(req.user!.id, req.body.item_ids, req.body.is_archived);
    res.json(result);
  })
);

/**
 * @route   DELETE /api/wardrobe/bulk/delete
 * @desc    Bulk delete items
 * @access  Private
 */
router.delete('/bulk/delete',
  body('item_ids')
    .isArray({ min: 1 })
    .withMessage('Item IDs array is required'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await wardrobeController.bulkDelete(req.user!.id, req.body.item_ids);
    res.json(result);
  })
);

// =============================================
// SEARCH AND SUGGESTIONS
// =============================================

/**
 * @route   GET /api/wardrobe/search
 * @desc    Advanced search with full-text search
 * @access  Private
 */
router.get('/search',
  queryValidator('q')
    .notEmpty()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Search query is required and must be between 1 and 100 characters'),
  queryValidator('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await wardrobeController.searchClothingItems(req.user!.id, req.query.q as string, req.query);
    res.json(result);
  })
);

/**
 * @route   GET /api/wardrobe/similar/:id
 * @desc    Find similar clothing items
 * @access  Private
 */
router.get('/similar/:id',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const result = await wardrobeController.getSimilarItems(req.user!.id, req.params.id);
    res.json(result);
  })
);

export default router; 