# Gemini API Setup Guide

This guide explains how to set up the Gemini API for the AI Style Assistant chat functionality.

## Prerequisites

1. A Google Cloud account
2. Access to Google AI Studio (https://makersuite.google.com/app/apikey)

## Setup Steps

### 1. Get Your Gemini API Key

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy the generated API key

### 2. Configure Environment Variables

1. Copy your API key to the `.env` file in the backend directory:

```bash
# Add this line to your .env file
GEMINI_API_KEY=your_actual_gemini_api_key_here
```

### 3. Test the Integration

Run the test script to verify everything is working:

```bash
cd backend
node test-gemini.js
```

You should see output like:
```
🔑 API Key found, testing Gemini connection...
📤 Sending test message...
✅ Gemini API is working!
📝 Response: A white shirt is a wardrobe staple that can be styled in countless ways...
```

### 4. Start the Backend Server

```bash
npm run dev
```

The Gemini chat endpoints will be available at:
- `POST /api/ai/chat` - Send messages to Gemini
- `POST /api/ai/chat/analyze-outfit` - Analyze outfit images
- `GET /api/ai/chat/history` - Get chat history
- `DELETE /api/ai/chat/history` - Clear chat history

## Features

### Chat Functionality
- Real-time fashion advice from Gemini AI
- Context-aware responses (user style, weather, etc.)
- Chat history persistence
- Fallback responses when API is unavailable

### Outfit Analysis
- Upload outfit images for AI analysis
- Get personalized styling advice
- Color coordination suggestions
- Accessory recommendations

### Quick Questions
- Pre-defined common fashion questions
- Instant AI responses
- Topic-based suggestions

## API Usage Limits

- Gemini Pro: 15 requests per minute
- Free tier includes generous usage limits
- Responses are cached to minimize API calls

## Troubleshooting

### Common Issues

1. **"GEMINI_API_KEY not found"**
   - Make sure you've added the API key to your `.env` file
   - Restart the server after adding the key

2. **"API key is invalid"**
   - Verify your API key is correct
   - Check that you have access to Gemini Pro

3. **"Rate limit exceeded"**
   - Wait a few minutes before trying again
   - Consider implementing request queuing for high traffic

4. **"Network error"**
   - Check your internet connection
   - Verify firewall settings allow outbound HTTPS

### Fallback Behavior

If the Gemini API is unavailable, the system will:
- Use pre-defined fallback responses
- Show appropriate error messages
- Continue functioning with basic features

## Security Notes

- Never commit your API key to version control
- Use environment variables for all sensitive data
- Monitor API usage to avoid unexpected charges
- Implement rate limiting for production use

## Cost Considerations

- Gemini Pro is free for most use cases
- Monitor usage in Google AI Studio dashboard
- Consider implementing caching to reduce API calls
- Set up billing alerts if needed 