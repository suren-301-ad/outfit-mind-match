# Background Removal Implementation

## Overview

The background removal functionality has been implemented in the Wearable API to automatically remove backgrounds from clothing images when users upload items to their wardrobe.

## Features

### 1. Automatic Background Removal
- **Integrated Processing**: Background removal is automatically applied when uploading clothing items
- **Multiple Formats**: Supports JPEG, PNG, and WebP images
- **Fallback Handling**: If background removal fails, the original image is preserved
- **Thumbnail Generation**: Creates optimized thumbnails for faster loading

### 2. API Endpoints

#### POST `/api/ai/remove-background`
Removes background from a single image.

**Request:**
```bash
curl -X POST http://localhost:5000/api/ai/remove-background \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "image=@clothing.jpg"
```

**Response:**
```json
{
  "success": true,
  "message": "Background removed successfully",
  "data": {
    "processed_image_url": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",
    "processing_time": 1250,
    "original_size": 1024000,
    "processed_format": "png"
  }
}
```

#### POST `/api/ai/process-clothing-image`
Processes clothing image with both background removal and AI analysis.

**Request:**
```bash
curl -X POST http://localhost:5000/api/ai/process-clothing-image \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "image=@clothing.jpg"
```

**Response:**
```json
{
  "success": true,
  "message": "Image processed successfully",
  "data": {
    "background_removal": {
      "success": true,
      "processed_image_url": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",
      "processing_time": 1250
    },
    "analysis": {
      "tags": {
        "category": "tops",
        "colors": ["blue", "white"],
        "style_tags": ["casual", "everyday"]
      },
      "confidence": 0.85,
      "processing_time": 500
    },
    "original_size": 1024000,
    "processed_format": "png"
  }
}
```

### 3. Wardrobe Integration

When adding clothing items through the wardrobe API, background removal is automatically applied:

```javascript
// Example: Adding clothing item with background removal
const formData = new FormData();
formData.append('image', imageFile);
formData.append('name', 'Blue T-Shirt');
formData.append('category', 'tops');
formData.append('primary_color', 'blue');

const response = await fetch('/api/wardrobe/items', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`
  },
  body: formData
});

const result = await response.json();
// result.item.background_removed_url contains the processed image URL
```

## Technical Implementation

### 1. ImageService Enhancements
- **Enhanced Processing**: The `processClothingImage` method now includes background removal
- **Thumbnail Generation**: Creates optimized thumbnails for better performance
- **Error Handling**: Graceful fallback if background removal fails

### 2. AIService Background Removal
- **Remove.bg API**: Primary method using the Remove.bg service (requires API key)
- **Fallback Processing**: Custom implementation using Sharp.js for edge detection
- **Color-based Masking**: Advanced image processing techniques for better results

### 3. File Storage
- **Organized Structure**: Images are stored in organized directories:
  - `/uploads/clothing/` - Original images
  - `/uploads/clothing/thumbnails/` - Thumbnails
  - `/uploads/clothing/processed/` - Background-removed images
- **Static Serving**: Images are served via `/uploads` endpoint

## Configuration

### Environment Variables
```bash
# Remove.bg API (optional - for enhanced background removal)
REMOVE_BG_API_KEY=your_remove_bg_api_key

# File upload limits
MAX_FILE_SIZE=10485760  # 10MB

# Base URL for image serving
BASE_URL=http://localhost:5000
```

### Dependencies
The implementation uses the following key dependencies:
- `sharp`: Image processing and manipulation
- `multer`: File upload handling
- `axios`: HTTP requests for external APIs

## Usage Examples

### Frontend Integration

```javascript
// Upload clothing item with background removal
async function uploadClothingItem(imageFile, itemData) {
  const formData = new FormData();
  formData.append('image', imageFile);
  
  // Add item metadata
  Object.keys(itemData).forEach(key => {
    formData.append(key, itemData[key]);
  });

  const response = await fetch('/api/wardrobe/items', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`
    },
    body: formData
  });

  const result = await response.json();
  
  if (result.success) {
    console.log('Original image:', result.item.image_url);
    console.log('Thumbnail:', result.item.thumbnail_url);
    console.log('Background removed:', result.item.background_removed_url);
  }
}
```

### Testing Background Removal

```javascript
// Test background removal endpoint
async function testBackgroundRemoval(imageFile) {
  const formData = new FormData();
  formData.append('image', imageFile);

  const response = await fetch('/api/ai/remove-background', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`
    },
    body: formData
  });

  const result = await response.json();
  
  if (result.success) {
    // Display the processed image
    const img = document.createElement('img');
    img.src = result.data.processed_image_url;
    document.body.appendChild(img);
  }
}
```

## Error Handling

The implementation includes comprehensive error handling:

1. **File Validation**: Checks file type and size before processing
2. **Processing Errors**: Graceful fallback if background removal fails
3. **API Errors**: Proper error responses with meaningful messages
4. **Storage Errors**: Handles file system errors gracefully

## Performance Considerations

- **Image Optimization**: Images are resized and optimized for web use
- **Thumbnail Generation**: Fast-loading thumbnails for grid views
- **Caching**: Static file serving with appropriate headers
- **Processing Time**: Background removal typically takes 1-3 seconds

## Future Enhancements

1. **Advanced AI Models**: Integration with more sophisticated ML models
2. **Batch Processing**: Process multiple images simultaneously
3. **Quality Settings**: User-configurable quality vs. speed trade-offs
4. **Preview Mode**: Real-time preview of background removal results 