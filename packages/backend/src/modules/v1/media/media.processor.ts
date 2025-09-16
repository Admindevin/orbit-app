import { Worker, Job } from 'bullmq';
import { createGCPStorageClient } from '../../../../config/gcp-storage.config';
import { createPubSubClient, PUBSUB_TOPICS } from '../../../../config/pubsub.config';
import { MediaService } from './media.service';
import { getEnvironment } from '../../../../config/env';

const env = getEnvironment();
const storage = createGCPStorageClient();
const pubsub = createPubSubClient();
const mediaService = new MediaService();

export interface MediaJobData {
  userId: string;
  fileId: string;
  originalName: string;
  mimeType: string;
  size: number;
  bucket: string;
  filePath: string;
  operation: 'process' | 'delete' | 'transform';
  options?: {
    width?: number;
    height?: number;
    format?: string;
    quality?: number;
  };
}

export class MediaProcessor {
  private worker: Worker;

  constructor() {
    this.worker = new Worker(
      'media-queue',
      async (job: Job<MediaJobData>) => {
        try {
          switch (job.data.operation) {
            case 'process':
              return await this.processMedia(job.data);
            case 'delete':
              return await this.deleteMedia(job.data);
            case 'transform':
              return await this.transformMedia(job.data);
            default:
              throw new Error(`Unknown operation: ${job.data.operation}`);
          }
        } catch (error) {
          console.error(`Media processing failed for job ${job.id}:`, error);
          throw error;
        }
      },
      {
        connection: {
          host: process.env.REDIS_HOST || 'localhost',
          port: parseInt(process.env.REDIS_PORT || '6379'),
        },
        concurrency: 5,
        limiter: {
          max: 10,
          duration: 1000,
        },
      }
    );

    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.worker.on('completed', (job: Job<MediaJobData>) => {
      console.log(`Media job ${job.id} completed successfully`);
      
      // Publish success event
      pubsub.topic(PUBSUB_TOPICS.ANALYTICS_EVENTS).publishMessage({
        data: Buffer.from(JSON.stringify({
          type: 'MEDIA_PROCESSED',
          jobId: job.id,
          userId: job.data.userId,
          fileId: job.data.fileId,
          timestamp: new Date().toISOString(),
          status: 'success'
        })),
        attributes: {
          event_type: 'MEDIA_PROCESSED',
          user_id: job.data.userId,
          status: 'success'
        }
      });
    });

    this.worker.on('failed', (job: Job<MediaJobData> | undefined, error: Error) => {
      console.error(`Media job ${job?.id} failed:`, error);
      
      if (job) {
        // Publish failure event
        pubsub.topic(PUBSUB_TOPICS.ANALYTICS_EVENTS).publishMessage({
          data: Buffer.from(JSON.stringify({
            type: 'MEDIA_PROCESSED',
            jobId: job.id,
            userId: job.data.userId,
            fileId: job.data.fileId,
            timestamp: new Date().toISOString(),
            status: 'failed',
            error: error.message
          })),
          attributes: {
            event_type: 'MEDIA_PROCESSED',
            user_id: job.data.userId,
            status: 'failed'
          }
        });
      }
    });

    this.worker.on('error', (error: Error) => {
      console.error('Media worker error:', error);
    });
  }

  private async processMedia(data: MediaJobData): Promise<any> {
    const { userId, fileId, mimeType, bucket, filePath, options } = data;
    
    console.log(`Processing media for user ${userId}, file: ${fileId}`);

    try {
      // Download file from GCS
      const file = storage.bucket(bucket).file(filePath);
      const [fileBuffer] = await file.download();

      // Process based on media type
      let processedUrl: string;
      let metadata: any = {};

      if (mimeType.startsWith('image/')) {
        const result = await mediaService.processImage(fileBuffer, mimeType, options);
        processedUrl = result.url;
        metadata = result.metadata;
      } else if (mimeType.startsWith('video/')) {
        const result = await mediaService.processVideo(fileBuffer, mimeType, options);
        processedUrl = result.url;
        metadata = result.metadata;
      } else {
        throw new Error(`Unsupported media type: ${mimeType}`);
      }

      // Update file metadata with processing info
      await file.setMetadata({
        metadata: {
          ...(await file.getMetadata())[0].metadata,
          processed: 'true',
          processedAt: new Date().toISOString(),
          ...metadata
        }
      });

      // Generate CDN URL
      const cdnUrl = mediaService.generateCdnUrl(processedUrl);

      console.log(`Media processing completed for file: ${fileId}`);
      
      return {
        success: true,
        originalUrl: `https://storage.googleapis.com/${bucket}/${filePath}`,
        processedUrl,
        cdnUrl,
        metadata
      };
    } catch (error) {
      console.error(`Media processing failed for file ${fileId}:`, error);
      throw error;
    }
  }

  private async deleteMedia(data: MediaJobData): Promise<any> {
    const { bucket, filePath } = data;
    
    try {
      const file = storage.bucket(bucket).file(filePath);
      
      // Check if file exists
      const [exists] = await file.exists();
      if (!exists) {
        console.warn(`File not found for deletion: ${filePath}`);
        return { success: true, message: 'File already deleted' };
      }

      // Delete file from GCS
      await file.delete();
      
      console.log(`Media deleted successfully: ${filePath}`);
      
      return { success: true, message: 'File deleted successfully' };
    } catch (error) {
      console.error(`Media deletion failed for file ${filePath}:`, error);
      throw error;
    }
  }

  private async transformMedia(data: MediaJobData): Promise<any> {
    const { userId, fileId, mimeType, bucket, filePath, options } = data;
    
    console.log(`Transforming media for user ${userId}, file: ${fileId}`);

    try {
      // Download file from GCS
      const file = storage.bucket(bucket).file(filePath);
      const [fileBuffer] = await file.download();

      // Transform based on media type
      let transformedUrl: string;
      let metadata: any = {};

      if (mimeType.startsWith('image/')) {
        const result = await mediaService.transformImage(fileBuffer, options);
        transformedUrl = result.url;
        metadata = result.metadata;
      } else if (mimeType.startsWith('video/')) {
        const result = await mediaService.transformVideo(fileBuffer, options);
        transformedUrl = result.url;
        metadata = result.metadata;
      } else {
        throw new Error(`Unsupported media type for transformation: ${mimeType}`);
      }

      // Update file metadata with transformation info
      await file.setMetadata({
        metadata: {
          ...(await file.getMetadata())[0].metadata,
          transformed: 'true',
          transformedAt: new Date().toISOString(),
          transformationOptions: options,
          ...metadata
        }
      });

      console.log(`Media transformation completed for file: ${fileId}`);
      
      return {
        success: true,
        transformedUrl,
        metadata
      };
    } catch (error) {
      console.error(`Media transformation failed for file ${fileId}:`, error);
      throw error;
    }
  }

  async close(): Promise<void> {
    await this.worker.close();
  }
}

// Singleton instance
export const mediaProcessor = new MediaProcessor();