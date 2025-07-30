import express from 'express';
import multer from 'multer';
import { body, validationResult } from 'express-validator';
import { asyncHandler, ValidationError, formatValidationErrors } from '../middleware/errorHandler';
import { AIService } from '../services/AIService';
import { GeminiService } from '../services/GeminiService';

const router = express.Router();
const aiService = new AIService();
const geminiService = new GeminiService();

// Configure multer for image uploads
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760'), // 10MB
    files: 1
  }
});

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
// GEMINI CHAT ROUTES
// =============================================

/**
 * @route   POST /api/ai/chat
 * @desc    Send a message to Gemini AI for fashion advice
 * @access  Private
 */
router.post('/chat',
  [
    body('message').isString().notEmpty().withMessage('Message is required'),
    body('context').optional().isObject().withMessage('Context must be an object'),
    handleValidationErrors
  ],
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const { message, context } = req.body;

    try {
      const response = await geminiService.sendMessage(message, context);
      
      res.json({
        success: true,
        data: response
      });
    } catch (error) {
      console.error('Gemini chat error:', error);
      res.status(500).json({
        success: false,
        message: 'Chat service unavailable',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  })
);

/**
 * @route   POST /api/ai/chat/analyze-outfit
 * @desc    Analyze outfit from image and get styling advice
 * @access  Private
 */
router.post('/chat/analyze-outfit',
  upload.single('image'),
  [
    body('message').optional().isString().withMessage('Message must be a string'),
    handleValidationErrors
  ],
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const { message } = req.body;
    
    if (!req.file) {
      throw new ValidationError('Image file is required');
    }

    try {
      const imageBase64 = req.file.buffer.toString('base64');
      const response = await geminiService.analyzeOutfitFromImage(imageBase64, message);
      
      res.json({
        success: true,
        data: response
      });
    } catch (error) {
      console.error('Outfit analysis error:', error);
      res.status(500).json({
        success: false,
        message: 'Outfit analysis failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  })
);

/**
 * @route   GET /api/ai/chat/history
 * @desc    Get chat history
 * @access  Private
 */
router.get('/chat/history',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    try {
      const history = geminiService.getHistory();
      
      res.json({
        success: true,
        data: {
          messages: history
        }
      });
    } catch (error) {
      console.error('Get chat history error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve chat history',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  })
);

/**
 * @route   DELETE /api/ai/chat/history
 * @desc    Clear chat history
 * @access  Private
 */
router.delete('/chat/history',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    try {
      geminiService.clearHistory();
      
      res.json({
        success: true,
        message: 'Chat history cleared successfully'
      });
    } catch (error) {
      console.error('Clear chat history error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to clear chat history',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  })
);

// =============================================
// AI SERVICE ROUTES
// =============================================

/**
 * @route   POST /api/ai/analyze-image
 * @desc    Analyze clothing image with AI
 * @access  Private
 */
router.post('/analyze-image',
  upload.single('image'),
  asyncHandler(async (req: express.Request, res: express.Response) => {
    if (!req.file) {
      throw new ValidationError('Image file is required');
    }

    try {
      const analysisResult = await aiService.analyzeClothingImage(req.file.buffer.toString('base64'));
      res.json({
        success: true,
        analysis: analysisResult
      });
    } catch (error) {
      res.json({
        success: false,
        message: 'AI analysis failed',
        fallback: {
          tags: {
            category: 'tops',
            colors: ['unknown'],
            style_tags: ['casual']
          },
          confidence: 0.5
        }
      });
    }
  })
);

/**
 * @route   POST /api/ai/remove-background
 * @desc    Remove background from clothing image
 * @access  Private
 */
router.post('/remove-background',
  upload.single('image'),
  asyncHandler(async (req: express.Request, res: express.Response) => {
    if (!req.file) {
      throw new ValidationError('Image file is required');
    }

    try {
      const result = await aiService.removeBackground(req.file.buffer);
      
      if (result.success) {
        res.json({
          success: true,
          message: 'Background removed successfully',
          data: {
            processed_image_url: result.processed_image_url,
            processing_time: result.processing_time,
            original_size: req.file.size,
            processed_format: 'png'
          }
        });
      } else {
        res.status(400).json({
          success: false,
          message: 'Background removal failed',
          error: 'Processing failed'
        });
      }
    } catch (error) {
      console.error('Background removal error:', error);
      res.status(500).json({
        success: false,
        message: 'Background removal failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  })
);

/**
 * @route   POST /api/ai/process-clothing-image
 * @desc    Process clothing image with background removal and AI analysis
 * @access  Private
 */
router.post('/process-clothing-image',
  upload.single('image'),
  asyncHandler(async (req: express.Request, res: express.Response) => {
    if (!req.file) {
      throw new ValidationError('Image file is required');
    }

    try {
      // Process background removal
      const backgroundResult = await aiService.removeBackground(req.file.buffer);
      
      // Analyze the image for clothing tags
      const analysisResult = await aiService.analyzeClothingImage(req.file.buffer.toString('base64'));
      
      res.json({
        success: true,
        message: 'Image processed successfully',
        data: {
          background_removal: {
            success: backgroundResult.success,
            processed_image_url: backgroundResult.processed_image_url,
            processing_time: backgroundResult.processing_time
          },
          analysis: {
            tags: analysisResult.tags,
            confidence: analysisResult.confidence,
            processing_time: analysisResult.processing_time
          },
          original_size: req.file.size,
          processed_format: 'png'
        }
      });
    } catch (error) {
      console.error('Image processing error:', error);
      res.status(500).json({
        success: false,
        message: 'Image processing failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  })
);

export default router; 