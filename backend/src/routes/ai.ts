import express from 'express';
import multer from 'multer';
import { body, validationResult } from 'express-validator';
import { asyncHandler, ValidationError, formatValidationErrors } from '../middleware/errorHandler';
import { AIService } from '../services/AIService';

const router = express.Router();
const aiService = new AIService();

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