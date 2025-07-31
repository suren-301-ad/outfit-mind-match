# Custom Background Removal API Integration

## Overview

The Wearable app is configured to use your custom background removal API running on `http://localhost:8000`. This document outlines the expected API interface.

## API Endpoint

**URL**: `http://localhost:8000/remove-background`  
**Method**: `POST`  
**Content-Type**: `multipart/form-data`

## Request Format

The API expects a FormData request with a file field:

```javascript
const formData = new FormData();
formData.append('file', imageBuffer, {
  filename: 'clothing.jpg',
  contentType: 'image/jpeg'
});
```

**Parameters**:
- `file`: The image file to process (JPEG, PNG, or WebP)

## Expected Response Format

The API should return a JSON response with one of these formats:

### Format 1 (Recommended)
```json
{
  "success": true,
  "image": "base64_encoded_image_data",
  "processing_time": 1500
}
```

### Format 2 (Alternative)
```json
{
  "success": true,
  "processed_image_url": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",
  "processing_time": 1500
}
```

### Format 3 (Minimal)
```json
{
  "image": "base64_encoded_image_data"
}
```

## Response Fields

- `success` (boolean, optional): Indicates if processing was successful
- `image` (string, required): Base64-encoded processed image (PNG format recommended)
- `processed_image_url` (string, optional): Alternative to `image` field
- `processing_time` (number, optional): Processing time in milliseconds

## Error Response

If processing fails, return:

```json
{
  "success": false,
  "error": "Error message describing what went wrong"
}
```

## Testing Your API

Run the test script to verify your API integration:

```bash
cd backend
node test-custom-bg-removal.js
```

This will:
1. Find a test image in `uploads/clothing/`
2. Send it to your API
3. Verify the response format
4. Save the processed image if successful

## FastAPI Example Implementation

Here's a basic FastAPI implementation that matches the expected interface:

```python
from fastapi import FastAPI, File, UploadFile
from fastapi.responses import JSONResponse
import base64
from PIL import Image
import io
import time

app = FastAPI()

@app.post("/remove-background")
async def remove_background(file: UploadFile = File(...)):
    start_time = time.time()
    
    try:
        # Read the uploaded image
        image_data = await file.read()
        image = Image.open(io.BytesIO(image_data))
        
        # Your background removal logic here
        # processed_image = your_bg_removal_function(image)
        
        # For testing, just return the original image
        # In production, apply your background removal algorithm
        processed_image = image
        
        # Convert to base64
        buffer = io.BytesIO()
        processed_image.save(buffer, format='PNG')
        image_base64 = base64.b64encode(buffer.getvalue()).decode()
        
        processing_time = int((time.time() - start_time) * 1000)
        
        return {
            "success": True,
            "image": image_base64,
            "processing_time": processing_time
        }
        
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={
                "success": False,
                "error": str(e)
            }
        )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
```

## If Using rembg Library

If your API uses the `rembg` library and you're getting the error "Input type <class '_io.BytesIO'> is not supported", add `force_return_bytes=True`:

```python
from fastapi import FastAPI, File, UploadFile
from fastapi.responses import JSONResponse
import base64
from rembg import remove
import io
import time

app = FastAPI()

@app.post("/remove-background")
async def remove_background(file: UploadFile = File(...)):
    start_time = time.time()
    
    try:
        # Read the uploaded image
        image_data = await file.read()
        
        # Remove background using rembg
        processed_image_bytes = remove(image_data, force_return_bytes=True)
        
        # Convert to base64
        image_base64 = base64.b64encode(processed_image_bytes).decode()
        
        processing_time = int((time.time() - start_time) * 1000)
        
        return {
            "success": True,
            "image": image_base64,
            "processing_time": processing_time
        }
        
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={
                "success": False,
                "error": str(e)
            }
        )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
```

## Environment Configuration

The API endpoint is configured via environment variable:

```bash
# In your .env file
CUSTOM_BG_REMOVAL_API=http://localhost:8000
```

## Integration Notes

- The app will automatically fall back to simple processing if your API fails
- Timeout is set to 10 seconds for API calls
- The processed image is saved as PNG format
- Base64 encoding should not include the data URL prefix (just the raw base64 string) 