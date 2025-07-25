import express from 'express';
import { query as queryValidator, validationResult } from 'express-validator';
import { asyncHandler, ValidationError, formatValidationErrors } from '../middleware/errorHandler';
import { WeatherService } from '../services/WeatherService';

const router = express.Router();
const weatherService = new WeatherService();

// Validation middleware
const validateCoordinates = [
  queryValidator('lat')
    .isFloat({ min: -90, max: 90 })
    .withMessage('Latitude must be between -90 and 90'),
  queryValidator('lon')
    .isFloat({ min: -180, max: 180 })
    .withMessage('Longitude must be between -180 and 180')
];

const validateCity = [
  queryValidator('city')
    .notEmpty()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('City name is required and must be less than 100 characters')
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
// WEATHER DATA ROUTES
// =============================================

/**
 * @route   GET /api/weather/current
 * @desc    Get current weather by coordinates
 * @access  Private
 */
router.get('/current',
  validateCoordinates,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const lat = parseFloat(req.query.lat as string);
    const lon = parseFloat(req.query.lon as string);
    
    const weather = await weatherService.getCurrentWeather(lat, lon);
    res.json({
      success: true,
      weather
    });
  })
);

/**
 * @route   GET /api/weather/city
 * @desc    Get current weather by city name
 * @access  Private
 */
router.get('/city',
  validateCity,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const city = req.query.city as string;
    
    const weather = await weatherService.getCurrentWeatherByCity(city);
    res.json({
      success: true,
      weather
    });
  })
);

/**
 * @route   GET /api/weather/forecast
 * @desc    Get weather forecast by coordinates
 * @access  Private
 */
router.get('/forecast',
  validateCoordinates,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const lat = parseFloat(req.query.lat as string);
    const lon = parseFloat(req.query.lon as string);
    
    const forecast = await weatherService.getWeatherForecast(lat, lon);
    res.json({
      success: true,
      forecast
    });
  })
);

/**
 * @route   GET /api/weather/alerts
 * @desc    Get weather alerts by coordinates
 * @access  Private
 */
router.get('/alerts',
  validateCoordinates,
  handleValidationErrors,
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const lat = parseFloat(req.query.lat as string);
    const lon = parseFloat(req.query.lon as string);
    
    const alerts = await weatherService.getWeatherAlerts(lat, lon);
    res.json({
      success: true,
      alerts
    });
  })
);

// =============================================
// CLOTHING RECOMMENDATIONS
// =============================================

/**
 * @route   POST /api/weather/clothing-recommendations
 * @desc    Get clothing recommendations based on weather
 * @access  Private
 */
router.post('/clothing-recommendations',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const weatherData = req.body.weather_data;
    
    if (!weatherData) {
      throw new ValidationError('Weather data is required');
    }
    
    const recommendations = weatherService.getClothingRecommendations(weatherData);
    res.json({
      success: true,
      recommendations
    });
  })
);

/**
 * @route   GET /api/weather/recommendations/:lat/:lon
 * @desc    Get clothing recommendations for location
 * @access  Private
 */
router.get('/recommendations/:lat/:lon',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const lat = parseFloat(req.params.lat);
    const lon = parseFloat(req.params.lon);
    
    if (isNaN(lat) || isNaN(lon)) {
      throw new ValidationError('Invalid coordinates');
    }
    
    const weather = await weatherService.getCurrentWeather(lat, lon);
    const recommendations = weatherService.getClothingRecommendations(weather.current);
    
    res.json({
      success: true,
      weather: weather.current,
      location: weather.location,
      recommendations
    });
  })
);

// =============================================
// CACHE MANAGEMENT
// =============================================

/**
 * @route   POST /api/weather/cleanup-cache
 * @desc    Clean up expired weather cache (admin only)
 * @access  Private
 */
router.post('/cleanup-cache',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    await weatherService.cleanupExpiredCache();
    res.json({
      success: true,
      message: 'Cache cleanup completed'
    });
  })
);

export default router; 