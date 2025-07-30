# Google AI Studio Integration Setup

This document explains how to set up and use Google AI Studio for vision analysis and text generation in the OutfitMind application.

## Overview

The application now supports Google AI Studio for:
- **Vision Analysis**: Automatic clothing item categorization and tagging using `gemini-1.5-flash`
- **Text Generation**: Styling advice and outfit suggestions using `gemma-2-27b-it`

## Environment Variables

Add these variables to your `.env` file:

```bash
# Google AI Studio Configuration
GOOGLE_AI_STUDIO_API_KEY=your_google_ai_studio_api_key_here

# Vision Model (for image analysis)
VISION_MODEL_PROVIDER=google_ai_studio
VISION_MODEL_NAME=gemini-1.5-flash
# Available vision models: gemini-1.5-flash, gemini-1.5-pro

# Text Model (for styling advice and text generation)  
TEXT_MODEL_PROVIDER=google_ai_studio
TEXT_MODEL_NAME=gemma-2-27b-it
# Available text models: gemma-1.1-2b-it, gemma-1.1-7b-it, gemma-2-2b-it, gemma-2-9b-it, gemma-2-27b-it

# Google AI Studio Endpoint
GOOGLE_AI_STUDIO_ENDPOINT=https://generativelanguage.googleapis.com

# Vision Processing Configuration (for image analysis)
VISION_MAX_TOKENS=1024
VISION_TEMPERATURE=0.4
VISION_TIMEOUT_MS=15000

# Text Processing Configuration (for styling advice)
TEXT_MAX_TOKENS=1024
TEXT_TEMPERATURE=0.7
TEXT_TIMEOUT_MS=30000
```

## Getting Your API Key

1. Visit [Google AI Studio](https://aistudio.google.com/)
2. Sign in with your Google account
3. Navigate to the API Keys section
4. Create a new API key
5. Copy the key and add it to your `.env` file

## Available Models

### Vision Models (for image analysis)
- `gemini-1.5-flash` (recommended) - Fast and efficient
- `gemini-1.5-pro` - More powerful but slower

### Text Models (for styling advice)
- `gemma-1.1-2b-it` - Small, fast
- `gemma-1.1-7b-it` - Medium size
- `gemma-2-2b-it` - Small, efficient
- `gemma-2-9b-it` - Medium size
- `gemma-2-27b-it` (recommended) - Large, high quality

## Testing the Integration

Run the test script to verify your setup:

```bash
cd backend
node test-google-ai-studio.js
```

This will test:
- Configuration validation
- Text generation for styling advice
- Outfit suggestions
- Vision analysis for clothing images

## Features

### Vision Analysis
When users upload clothing images, the system will:
1. Remove the background using existing services
2. Analyze the image using Google AI Studio vision model
3. Extract clothing category, colors, patterns, materials, style tags
4. Provide care instructions and season suitability

### Text Generation
The system provides:
- Personalized styling advice based on user preferences
- Outfit suggestions considering weather and occasion
- Quick fashion tips and recommendations

## Fallback Behavior

If Google AI Studio is not configured or fails:
- Vision analysis falls back to rule-based categorization
- Text generation provides pre-written fashion advice
- All features continue to work with reduced accuracy

## Performance Considerations

- Vision analysis typically takes 1-3 seconds
- Text generation takes 2-5 seconds
- Both services have timeout limits to prevent hanging
- Responses are cached where appropriate

## Error Handling

The integration includes comprehensive error handling:
- API key validation
- Network timeout protection
- JSON parsing error recovery
- Graceful fallback to rule-based systems

## Cost Optimization

- Use `gemini-1.5-flash` for vision (faster, cheaper)
- Use `gemma-2-27b-it` for text (high quality)
- Implement caching for repeated requests
- Monitor API usage in Google AI Studio dashboard

## Troubleshooting

### Common Issues

1. **"API key not configured"**
   - Check your `.env` file has `GOOGLE_AI_STUDIO_API_KEY`
   - Verify the API key is valid in Google AI Studio

2. **"Vision analysis failed"**
   - Check image format (JPEG/PNG supported)
   - Verify image size (max 10MB)
   - Ensure network connectivity

3. **"Text generation timeout"**
   - Increase `TEXT_TIMEOUT_MS` in environment
   - Check network stability
   - Consider using smaller text model

### Debug Mode

Enable detailed logging by setting:
```bash
LOG_LEVEL=debug
```

This will show API requests, responses, and error details.

## Integration Points

The Google AI Studio service integrates with:
- `AIService.ts` - Main AI service wrapper
- `WardrobeController.ts` - Clothing item upload and analysis
- `AIStylistService.ts` - Fashion advice generation
- `SuggestionsController.ts` - Outfit recommendations

## Future Enhancements

- Support for more vision models
- Advanced prompt engineering
- Multi-language support
- Batch processing for multiple images
- Custom model fine-tuning 