import sharp from 'sharp';
import ffmpeg from 'fluent-ffmpeg';
import { PassThrough } from 'stream';
import { createGCPStorageClient } from '../../../../config/gcp-storage.config';
import { cdnService } from './media.cdn';
import { gcpMediaService } from './media.gcp';
import { createPubSubClient, PUBSUB_TOPICS } from '../../../../config/pubsub.config';

const storage = createGCPStorageClient();
const pubsub = createPubSubClient();

export interface MediaProcessingOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'webp' | 'jpeg' | 'png' | 'avif';
  fit?: 'cover' | 'contain' | 'fill' | 'inside' | 'outside';
  compressionLevel?: number;
}

export interface ProcessedMediaResult {
  url: string;
  metadata: {
    width: number;
    height: number;
    format: string;
    size: number;
    duration?: number;
    bitrate?: number;
  };
}

export class MediaService {
  async processImage(
    buffer: Buffer, 
    mimeType: string, 
    options: MediaProcessingOptions = {}
  ): Promise<ProcessedMediaResult> {
    try {
      let image = sharp(buffer);

      // Get original metadata
      const metadata = await image.metadata();

      // Apply transformations
      if (options.width || options.height) {
        image = image.resize({
          width: options.width,
          height: options.height,
          fit: options.fit || 'cover',
          withoutEnlargement: true
        });
      }

      // Set quality and format
      if (options.format) {
        switch (options.format) {
          case 'webp':
            image = image.webp({ quality: options.quality || 80 });
            break;
          case 'jpeg':
            image = image.jpeg({ quality: options.quality || 80 });
            break;
          case 'png':
            image = image.png({ compressionLevel: options.compressionLevel || 6 });
            break;
          case 'avif':
            image = image.avif({ quality: options.quality || 50 });
            break;
        }
      } else {
        // Default to WebP for better compression
        image = image.webp({ quality: options.quality || 80 });
      }

      // Process image
      const processedBuffer = await image.toBuffer();
      const processedMetadata = await sharp(processedBuffer).metadata();

      // Upload processed image to GCS
      const filePath = `processed/${Date.now()}_${Math.random().toString(36).substring(7)}.${processedMetadata.format}`;
      const file = storage.bucket(process.env.GCP_STORAGE_BUCKET || 'orbit-media-bucket').file(filePath);

      await file.save(processedBuffer, {
        metadata: {
          contentType: `image/${processedMetadata.format}`,
          metadata: {
            originalWidth: metadata.width,
            originalHeight: metadata.height,
            processedWidth: processedMetadata.width,
            processedHeight: processedMetadata.height,
            format: processedMetadata.format,
            quality: options.quality,
            processedAt: new Date().toISOString()
          }
        }
      });

      // Generate CDN URL
      const cdnUrl = cdnService.generateImageURL(filePath, {
        width: options.width,
        height: options.height,
        quality: options.quality,
        format: options.format as any
      });

      return {
        url: cdnUrl,
        metadata: {
          width: processedMetadata.width || 0,
          height: processedMetadata.height || 0,
          format: processedMetadata.format || 'unknown',
          size: processedBuffer.length
        }
      };
    } catch (error) {
      console.error('Image processing failed:', error);
      throw new Error(`Image processing failed: ${error.message}`);
    }
  }

  async processVideo(
    buffer: Buffer, 
    mimeType: string, 
    options: MediaProcessingOptions = {}
  ): Promise<ProcessedMediaResult> {
    return new Promise((resolve, reject) => {
      try {
        const outputPath = `processed/videos/${Date.now()}_${Math.random().toString(36).substring(7)}.mp4`;
        const outputStream = new PassThrough();
        let duration = 0;
        let bitrate = 0;

        ffmpeg()
          .input(buffer)
          .inputFormat(this.getVideoFormat(mimeType))
          .outputOptions([
            '-c:v libx264',
            '-preset fast',
            '-crf 23',
            '-c:a aac',
            '-b:a 128k',
            '-movflags frag_keyframe+empty_moov',
            '-f mp4'
          ])
          .on('codecData', (data) => {
            duration = parseFloat(data.duration);
            bitrate = parseInt(data.bitrate);
          })
          .on('error', (error) => {
            reject(new Error(`Video processing failed: ${error.message}`));
          })
          .on('end', async () => {
            try {
              const outputBuffer = outputStream.read();
              const file = storage.bucket(process.env.GCP_STORAGE_BUCKET || 'orbit-media-bucket').file(outputPath);

              await file.save(outputBuffer, {
                metadata: {
                  contentType: 'video/mp4',
                  metadata: {
                    duration,
                    bitrate,
                    processedAt: new Date().toISOString(),
                    originalFormat: mimeType
                  }
                }
              });

              const cdnUrl = cdnService.generateVideoURL(outputPath, {
                width: options.width,
                height: options.height,
                quality: options.quality
              });

              resolve({
                url: cdnUrl,
                metadata: {
                  width: 0, // Would need to extract from video
                  height: 0,
                  format: 'mp4',
                  size: outputBuffer.length,
                  duration,
                  bitrate
                }
              });
            } catch (error) {
              reject(error);
            }
          })
          .pipe(outputStream, { end: true });
      } catch (error) {
        reject(error);
      }
    });
  }

  async transformImage(buffer: Buffer, options: MediaProcessingOptions = {}): Promise<ProcessedMediaResult> {
    // Similar to processImage but for already uploaded images
    return this.processImage(buffer, 'image/jpeg', options);
  }

  async transformVideo(buffer: Buffer, options: MediaProcessingOptions = {}): Promise<ProcessedMediaResult> {
    // Similar to processVideo but for already uploaded videos
    return this.processVideo(buffer, 'video/mp4', options);
  }

  async generateThumbnail(videoBuffer: Buffer, timeInSeconds: number = 1): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const thumbnailStream = new PassThrough();
      let thumbnailBuffer = Buffer.alloc(0);

      thumbnailStream.on('data', (chunk) => {
        thumbnailBuffer = Buffer.concat([thumbnailBuffer, chunk]);
      });

      thumbnailStream.on('end', () => {
        resolve(thumbnailBuffer);
      });

      ffmpeg()
        .input(videoBuffer)
        .seekInput(timeInSeconds)
        .outputOptions([
          '-vframes 1',
          '-f image2pipe',
          '-vcodec png'
        ])
        .on('error', (error) => {
          reject(new Error(`Thumbnail generation failed: ${error.message}`));
        })
        .pipe(thumbnailStream, { end: true });
    });
  }

  async compressImage(buffer: Buffer, quality: number = 80): Promise<Buffer> {
    return sharp(buffer)
      .jpeg({ quality })
      .toBuffer();
  }

  async validateImage(buffer: Buffer): Promise<{ isValid: boolean; errors: string[] }> {
    const errors: string[] = [];
    
    try {
      const image = sharp(buffer);
      const metadata = await image.metadata();

      // Check dimensions
      if (metadata.width && metadata.width > 10000) {
        errors.push('Image width too large');
      }
      if (metadata.height && metadata.height > 10000) {
        errors.push('Image height too large');
      }

      // Check file size
      if (buffer.length > 10 * 1024 * 1024) { // 10MB
        errors.push('Image size too large');
      }

      return { isValid: errors.length === 0, errors };
    } catch (error) {
      return { isValid: false, errors: ['Invalid image file'] };
    }
  }

  async validateVideo(buffer: Buffer): Promise<{ isValid: boolean; errors: string[] }> {
    const errors: string[] = [];
    
    // Basic validation - in real implementation, use proper video validation
    if (buffer.length > 100 * 1024 * 1024) { // 100MB
      errors.push('Video size too large');
    }

    // Check if buffer looks like a video file
    const header = buffer.slice(0, 4).toString('hex');
    const videoSignatures = ['66747970', '00000018', '1a45dfa3']; // MP4, MOV, MKV signatures

    if (!videoSignatures.some(sig => header.startsWith(sig))) {
      errors.push('Invalid video file format');
    }

    return { isValid: errors.length === 0, errors };
  }

  generateCdnUrl(filePath: string): string {
    return cdnService.generateImageURL(filePath);
  }

  private getVideoFormat(mimeType: string): string {
    const formats: Record<string, string> = {
      'video/mp4': 'mp4',
      'video/quicktime': 'mov',
      'video/x-msvideo': 'avi',
      'video/webm': 'webm',
      'video/mpeg': 'mpeg'
    };

    return formats[mimeType] || 'mp4';
  }

  async getMediaInfo(filePath: string): Promise<any> {
    const file = storage.bucket(process.env.GCP_STORAGE_BUCKET || 'orbit-media-bucket').file(filePath);
    const [metadata] = await file.getMetadata();
    return metadata;
  }

  async cleanupTempFiles(olderThanHours: number = 24): Promise<void> {
    const cutoffTime = Date.now() - (olderThanHours * 60 * 60 * 1000);
    
    const [files] = await storage.bucket(process.env.GCP_STORAGE_BUCKET || 'orbit-media-bucket')
      .getFiles({ prefix: 'temp/' });

    for (const file of files) {
      const [metadata] = await file.getMetadata();
      const createdTime = new Date(metadata.timeCreated).getTime();
      
      if (createdTime < cutoffTime) {
        await file.delete();
        console.log(`Deleted temp file: ${file.name}`);
      }
    }
  }
}

export const mediaService = new MediaService();