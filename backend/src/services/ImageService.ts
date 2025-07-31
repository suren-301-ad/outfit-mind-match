import sharp from 'sharp';
import path from 'path';
import fs from 'fs/promises';
import { AIService } from './AIService';

export interface ProcessedImageResult {
  imageUrl: string;
  thumbnailUrl: string;
  backgroundRemovedUrl: string | null;
}

export class ImageService {
  private aiService = new AIService();
  private uploadDir = 'uploads/clothing/';
  private baseUrl = process.env.BASE_URL || 'http://localhost:5000';

  constructor() {
    this.ensureUploadDirs();
  }

  // Ensure upload directories exist
  private async ensureUploadDirs(): Promise<void> {
    try {
      await fs.mkdir(this.uploadDir, { recursive: true });
      await fs.mkdir(path.join(this.uploadDir, 'thumbnails'), { recursive: true });
      await fs.mkdir(path.join(this.uploadDir, 'processed'), { recursive: true });
    } catch (error) {
      console.error('Failed to create upload directories:', error);
    }
  }

  // Process clothing image with background removal
  async processClothingImage(file: any): Promise<ProcessedImageResult> {
    const timestamp = Date.now();
    const fileExt = path.extname(file.originalname);
    const baseName = `${timestamp}-${Math.round(Math.random() * 1E9)}`;

    console.log('Starting image processing for:', file.originalname);
    console.log('File size:', file.size, 'bytes');

    try {
      const buffer = await fs.readFile(file.path);
      console.log('File read successfully, buffer size:', buffer.length, 'bytes');

      // Process background removal first
      let backgroundRemovedUrl: string | null = null;
      let processedBuffer: Buffer | null = null;
      
      try {
        // Use the buffer we already read from the file
        const backgroundRemovalResult = await this.aiService.removeBackground(buffer);
        
        if (backgroundRemovalResult.success) {
          // Convert base64 data URL to buffer
          const base64Data = backgroundRemovalResult.processed_image_url.split(',')[1];
          processedBuffer = Buffer.from(base64Data, 'base64');
          
          // Save background removed image
          const processedPath = path.join(this.uploadDir, 'processed', `${baseName}_bg_removed.png`);
          await fs.writeFile(processedPath, processedBuffer);
          
          backgroundRemovedUrl = `${this.baseUrl}/uploads/clothing/processed/${baseName}_bg_removed.png`;
          console.log('Background removal successful, saved to:', processedPath);
        }
      } catch (bgError) {
        console.error('Background removal failed, continuing without it:', bgError);
      }

      // Create thumbnail from processed image if available, otherwise from original
      const thumbnailSourceBuffer = processedBuffer || buffer;
      console.log('Creating thumbnail from', processedBuffer ? 'processed image' : 'original image');
      const thumbnailBuffer = await this.createThumbnail(thumbnailSourceBuffer);
      const thumbnailPath = path.join(this.uploadDir, 'thumbnails', `${baseName}_thumb.png`);
      await fs.writeFile(thumbnailPath, thumbnailBuffer);
      console.log('Thumbnail created successfully:', thumbnailPath);

      return {
        imageUrl: `${this.baseUrl}/uploads/clothing/${baseName}${fileExt}`,
        thumbnailUrl: `${this.baseUrl}/uploads/clothing/thumbnails/${baseName}_thumb.png`,
        backgroundRemovedUrl
      };
    } catch (error) {
      console.error('Image processing failed:', error);
      throw new Error('Failed to process image');
    }
  }

  // Optimize image for web
  private async optimizeImage(buffer: Buffer): Promise<Buffer> {
    return sharp(buffer)
      .resize(1200, 1200, {
        fit: 'inside',
        withoutEnlargement: true
      })
      .jpeg({
        quality: 85,
        progressive: true
      })
      .toBuffer();
  }

  // Create thumbnail
  private async createThumbnail(buffer: Buffer): Promise<Buffer> {
    return sharp(buffer)
      .resize(300, 300, {
        fit: 'cover',
        position: 'center'
      })
      .png({
        quality: 90,
        compressionLevel: 6
      })
      .toBuffer();
  }

  // Delete image files
  async deleteImage(imageUrl: string): Promise<void> {
    try {
      const filename = path.basename(imageUrl);
      const baseName = filename.split('.')[0];

      // Paths to delete
      const paths = [
        path.join(this.uploadDir, filename),
        path.join(this.uploadDir, 'thumbnails', `${baseName}_thumb.png`),
        path.join(this.uploadDir, 'processed', `${baseName}_bg_removed.png`)
      ];

      // Delete files (ignore errors for missing files)
      await Promise.allSettled(
        paths.map(filePath => fs.unlink(filePath))
      );
    } catch (error) {
      console.error('Failed to delete image files:', error);
    }
  }

  // Validate image file
  static validateImageFile(file: any): { valid: boolean; error?: string } {
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const maxSize = parseInt(process.env.MAX_FILE_SIZE || '10485760'); // 10MB

    if (!allowedMimes.includes(file.mimetype)) {
      return {
        valid: false,
        error: 'Invalid file type. Only JPEG, PNG, and WebP images are allowed.'
      };
    }

    if (file.size > maxSize) {
      return {
        valid: false,
        error: `File size too large. Maximum size is ${Math.round(maxSize / 1048576)}MB.`
      };
    }

    return { valid: true };
  }

  // Get image metadata
  async getImageMetadata(buffer: Buffer): Promise<any> {
    try {
      const metadata = await sharp(buffer).metadata();
      return {
        width: metadata.width,
        height: metadata.height,
        format: metadata.format,
        size: metadata.size,
        hasAlpha: metadata.hasAlpha,
        colorSpace: metadata.space
      };
    } catch (error) {
      console.error('Failed to get image metadata:', error);
      return null;
    }
  }

  // Generate image variants for different use cases
  async generateImageVariants(buffer: Buffer, baseName: string): Promise<{ [key: string]: string }> {
    const variants = {
      small: { width: 150, height: 150 },
      medium: { width: 400, height: 400 },
      large: { width: 800, height: 800 }
    };

    const urls: { [key: string]: string } = {};

    for (const [variant, dimensions] of Object.entries(variants)) {
      try {
        const variantBuffer = await sharp(buffer)
          .resize(dimensions.width, dimensions.height, {
            fit: 'cover',
            position: 'center'
          })
          .jpeg({ quality: 80 })
          .toBuffer();

        const variantPath = path.join(this.uploadDir, `${baseName}_${variant}.jpg`);
        await fs.writeFile(variantPath, variantBuffer);
        
        urls[variant] = `${this.baseUrl}/uploads/clothing/${baseName}_${variant}.jpg`;
      } catch (error) {
        console.error(`Failed to generate ${variant} variant:`, error);
      }
    }

    return urls;
  }

  // Crop image to specific aspect ratio
  async cropToAspectRatio(buffer: Buffer, aspectRatio: string = '1:1'): Promise<Buffer> {
    const [widthRatio, heightRatio] = aspectRatio.split(':').map(Number);
    
    const metadata = await sharp(buffer).metadata();
    if (!metadata.width || !metadata.height) {
      throw new Error('Unable to get image dimensions');
    }

    const targetAspectRatio = widthRatio / heightRatio;
    const currentAspectRatio = metadata.width / metadata.height;

    let cropWidth = metadata.width;
    let cropHeight = metadata.height;

    if (currentAspectRatio > targetAspectRatio) {
      // Image is too wide
      cropWidth = Math.round(metadata.height * targetAspectRatio);
    } else {
      // Image is too tall
      cropHeight = Math.round(metadata.width / targetAspectRatio);
    }

    return sharp(buffer)
      .extract({
        left: Math.round((metadata.width - cropWidth) / 2),
        top: Math.round((metadata.height - cropHeight) / 2),
        width: cropWidth,
        height: cropHeight
      })
      .toBuffer();
  }

  // Add watermark to image
  async addWatermark(buffer: Buffer, watermarkText: string = 'Wearable'): Promise<Buffer> {
    const metadata = await sharp(buffer).metadata();
    const fontSize = Math.max(20, Math.round((metadata.width || 800) / 40));

    // Create SVG watermark
    const svgWatermark = `
      <svg width="${metadata.width}" height="${metadata.height}">
        <text x="95%" y="95%" 
              font-family="Arial, sans-serif" 
              font-size="${fontSize}" 
              fill="rgba(255,255,255,0.7)" 
              text-anchor="end" 
              dominant-baseline="text-bottom">
          ${watermarkText}
        </text>
      </svg>
    `;

    return sharp(buffer)
      .composite([{
        input: Buffer.from(svgWatermark),
        gravity: 'southeast'
      }])
      .toBuffer();
  }
} 