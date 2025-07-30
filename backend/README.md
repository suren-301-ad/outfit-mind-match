# Wearable Backend API

Smart wardrobe application backend built with Node.js, Express, TypeScript, and PostgreSQL.

## Features

- **Authentication & Authorization**: JWT-based auth with email/password and OAuth (Google, Apple)
- **Wardrobe Management**: Upload, categorize, and track clothing items with AI-powered tagging
- **Daily Suggestions**: Weather-based outfit recommendations using AI algorithms
- **Social Features**: Share outfits, interact with community posts, comments, and likes
- **Analytics**: Track wear frequency, wardrobe statistics, and user insights
- **Weather Integration**: OpenWeatherMap API for location-based outfit suggestions
- **AI Services**: Automated image processing, background removal, and clothing recognition
- **Gemini AI Chat**: Real-time fashion advice and styling tips using Google's Gemini AI
- **Notifications**: In-app and email notifications for reminders and updates

## Tech Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js with comprehensive middleware
- **Database**: PostgreSQL with connection pooling
- **Authentication**: JWT with refresh tokens, Passport.js for OAuth
- **Image Processing**: Sharp for optimization, remove.bg API for background removal
- **AI Integration**: Custom vision models for clothing recognition
- **Validation**: express-validator for request validation
- **File Upload**: Multer with configurable storage
- **Error Handling**: Centralized error handling with custom error classes

## Project Structure

```
backend/
├── src/
│   ├── config/           # Configuration files (passport, etc.)
│   ├── controllers/      # Request handlers and business logic
│   ├── database/         # Database connection and schema
│   ├── middleware/       # Custom middleware (auth, error handling)
│   ├── models/           # TypeScript interfaces and types
│   ├── routes/           # API route definitions
│   ├── services/         # External service integrations
│   ├── types/            # Type definitions
│   ├── utils/            # Utility functions
│   └── server.ts         # Main application entry point
├── uploads/              # File storage directory
├── package.json          # Dependencies and scripts
└── tsconfig.json         # TypeScript configuration
```

## Installation & Setup

### Prerequisites

- Node.js (v18 or later)
- PostgreSQL (v14 or later)
- npm or yarn package manager
- Google AI Studio account (for Gemini API)

### Gemini AI Setup

The AI Style Assistant uses Google's Gemini AI for chat functionality. To set up:

1. **Get Gemini API Key**
   - Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
   - Create a new API key
   - Add it to your `.env` file: `GEMINI_API_KEY=your_key_here`

2. **Test Integration**
   ```bash
   node test-gemini.js
   ```

3. **Setup Guide**
   - See `GEMINI_SETUP.md` for detailed setup instructions

### Environment Setup

1. **Clone the repository and navigate to backend directory**
   ```bash
   cd backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Configuration**
   ```bash
   cp env.example .env
   ```
   
   Update the `.env` file with your configuration:
   ```env
   # Database
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=wearable_db
   DB_USER=postgres
   DB_PASSWORD=your_password
   
   # JWT Secrets
   JWT_SECRET=your_super_secret_jwt_key_here_at_least_32_characters
   JWT_REFRESH_SECRET=your_super_secret_refresh_key_here_at_least_32_characters
   
   # API Keys
   OPENWEATHER_API_KEY=your_openweather_api_key
   REMOVE_BG_API_KEY=your_remove_bg_api_key
   ```

4. **Database Setup**
   ```bash
   # Create database
   createdb wearable_db
   
   # Run database schema
   psql -d wearable_db -f src/database/schema.sql
   ```

5. **Create Upload Directories**
   ```bash
   mkdir -p uploads/clothing/thumbnails
   mkdir -p uploads/clothing/processed
   mkdir -p uploads/posts
   ```

### Development

```bash
# Start development server with hot reload
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

The API will be available at `http://localhost:5000`

## API Documentation

### Authentication

All API endpoints except authentication routes require a valid JWT token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

### Core Endpoints

#### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/refresh` - Refresh JWT token
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user profile

#### Wardrobe Management
- `GET /api/wardrobe` - Get user's clothing items
- `POST /api/wardrobe` - Add new clothing item
- `GET /api/wardrobe/:id` - Get specific clothing item
- `PUT /api/wardrobe/:id` - Update clothing item
- `DELETE /api/wardrobe/:id` - Delete clothing item
- `GET /api/wardrobe/stats` - Get wardrobe statistics

#### Daily Suggestions
- `GET /api/suggestions/daily` - Get daily outfit suggestions
- `POST /api/suggestions/daily/regenerate` - Generate new suggestions
- `POST /api/suggestions/:id/rate` - Rate a suggestion
- `POST /api/suggestions/:id/worn` - Mark suggestion as worn

#### Weather Integration
- `GET /api/weather/current` - Get current weather by coordinates
- `GET /api/weather/city` - Get weather by city name
- `POST /api/weather/clothing-recommendations` - Get clothing recommendations

#### AI Chat (Gemini)
- `POST /api/ai/chat` - Send message to Gemini AI
- `POST /api/ai/chat/analyze-outfit` - Analyze outfit image
- `GET /api/ai/chat/history` - Get chat history
- `DELETE /api/ai/chat/history` - Clear chat history

#### Social Features
- `GET /api/feed` - Get feed posts
- `POST /api/feed/posts` - Create new post
- `POST /api/feed/posts/:id/like` - Like/unlike post
- `POST /api/feed/posts/:id/comments` - Add comment

### Request/Response Examples

#### Register User
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePassword123!",
    "display_name": "John Doe",
    "style_aesthetic": "minimalist"
  }'
```

#### Upload Clothing Item
```bash
curl -X POST http://localhost:5000/api/wardrobe \
  -H "Authorization: Bearer <token>" \
  -F "image=@/path/to/image.jpg" \
  -F "name=Blue Jeans" \
  -F "category=bottoms" \
  -F "primary_color=blue" \
  -F "style_tags=[\"casual\", \"everyday\"]"
```

## Configuration

### Database Configuration

The application uses PostgreSQL with connection pooling. Configure database settings in your `.env` file:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=wearable_db
DB_USER=postgres
DB_PASSWORD=your_password
```

### JWT Configuration

Configure JWT settings for authentication:

```env
JWT_SECRET=your_super_secret_jwt_key_here_at_least_32_characters
JWT_REFRESH_SECRET=your_super_secret_refresh_key_here_at_least_32_characters
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
```

### External Service Configuration

#### Weather Service (OpenWeatherMap)
```env
OPENWEATHER_API_KEY=your_api_key_here
```

#### AI Services
```env
REMOVE_BG_API_KEY=your_remove_bg_api_key
CUSTOM_VISION_API_KEY=your_azure_api_key
CUSTOM_VISION_ENDPOINT=https://your-region.api.cognitive.microsoft.com/
GEMINI_API_KEY=your_gemini_api_key_here
```

## Security Features

- **Input Validation**: Comprehensive request validation using express-validator
- **SQL Injection Protection**: Parameterized queries and prepared statements
- **Authentication**: JWT-based authentication with refresh token rotation
- **Rate Limiting**: Configurable rate limiting per endpoint
- **CORS Protection**: Configurable CORS policies
- **Helmet Security**: Security headers and XSS protection
- **File Upload Security**: Type validation and size limits

## Error Handling

The API uses centralized error handling with consistent error responses:

```json
{
  "success": false,
  "message": "Error description",
  "code": "ERROR_CODE",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

Common error codes:
- `VALIDATION_ERROR` - Request validation failed
- `AUTH_ERROR` - Authentication failed
- `NOT_FOUND` - Resource not found
- `RATE_LIMIT_EXCEEDED` - Too many requests

## Testing

```bash
# Run tests (when implemented)
npm test

# Run linting
npm run lint

# Run type checking
npm run type-check
```

## Deployment

### Production Build

```bash
npm run build
npm start
```

### Environment Variables

Ensure all required environment variables are set in production:
- Database credentials
- JWT secrets
- API keys for external services
- CORS and security settings

### Database Migration

Run database schema in production:
```bash
psql -d $DATABASE_URL -f src/database/schema.sql
```

## API Rate Limits

- Authentication endpoints: 5 requests per minute
- File upload endpoints: 10 uploads per 15 minutes
- General API endpoints: 100 requests per 15 minutes

## Support & Contributing

For support or to contribute to the project, please refer to the main project documentation.

## License

This project is licensed under the ISC License. 