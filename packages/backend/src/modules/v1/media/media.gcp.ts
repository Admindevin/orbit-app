import { Storage, File } from '@google-cloud/storage';
import { createGCPStorageClient } from '../../../../config/gcp-storage.config';
import { getEnvironment } from '../../../../config/env';
import { createPubSubClient, PUBSUB_TOPICS } from '../../../../config/pubsub.config';

const env = getEnvironment();
const storage = createGCPStorageClient();
const pubsub = createPubSubClient();

export interface GCPStorageConfig {
  bucket: string;
  maxFileSize: number;
  allowedMimeTypes: string[];
  cacheControl: string;
  contentDisposition: string;
}

export interface UploadOptions {
  userId: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  folder?: string;
  isPublic?: boolean;
  metadata?: Record<string, string>;
}

export interface UploadResult {
  fileId: string;
  fileName: string;
  filePath: string;
  publicUrl: string;
  signedUrl?: string;
  size: number;
  mimeType: string;
  bucket: string;
  metadata: Record<string, string>;
}

export class GCPMediaService {
  private config: GCPStorageConfig;

  constructor() {
    this.config = this.getStorageConfig();
  }

  private getStorageConfig(): GCPStorageConfig {
    return {
      bucket: process.env.GCP_STORAGE_BUCKET || 'orbit-media-bucket',
      maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '104857600'), // 100MB
      allowedMimeTypes: [
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp',
        'video/mp4',
        'video/quicktime',
        'video/x-msvideo',
        'video/webm',
        'application/pdf'
      ],
      cacheControl: 'public, max-age=31536000',
      contentDisposition: 'inline'
    };
  }

  async generateUploadURL(options: UploadOptions): Promise<{ uploadUrl: string; filePath: string }> {
    this.validateUpload(options);

    const filePath = this.generateFilePath(options);
    const file = storage.bucket(this.config.bucket).file(filePath);

    const [uploadUrl] = await file.getSignedUrl({
      version: 'v4',
      action: 'write',
      expires: Date.now() + 15 * 60 * 1000, // 15 minutes
      contentType: options.mimeType,
      extensionHeaders: {
        'x-goog-meta-user-id': options.userId,
        'x-goog-meta-original-filename': options.fileName,
        ...options.metadata
      }
    });

    return { uploadUrl, filePath };
  }

  async completeUpload(filePath: string, metadata: Record<string, string> = {}): Promise<UploadResult> {
    const file = storage.bucket(this.config.bucket).file(filePath);
    
    // Set file metadata
    await file.setMetadata({
      metadata: {
        ...metadata,
        uploadedAt: new Date().toISOString(),
        processed: 'false'
      },
      cacheControl: this.config.cacheControl,
      contentDisposition: this.config.contentDisposition
    });

    // Make file public if needed
    if (metadata.isPublic === 'true') {
      await file.makePublic();
    }

    const [fileMetadata] = await file.getMetadata();
    const publicUrl = `https://storage.googleapis.com/${this.config.bucket}/${filePath}`;

    // Publish upload complete event
    await pubsub.topic(PUBSUB_TOPICS.ANALYTICS_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'MEDIA_UPLOADED',
        filePath,
        userId: metadata.userId,
        fileSize: parseInt(fileMetadata.size || '0'),
        mimeType: fileMetadata.contentType,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'MEDIA_UPLOADED',
        user_id: metadata.userId,
        file_path: filePath
      }
    });

    return {
      fileId: fileMetadata.id,
      fileName: fileMetadata.name,
      filePath,
      publicUrl,
      size: parseInt(fileMetadata.size || '0'),
      mimeType: fileMetadata.contentType,
      bucket: this.config.bucket,
      metadata: fileMetadata.metadata || {}
    };
  }

  async deleteFile(filePath: string): Promise<void> {
    const file = storage.bucket(this.config.bucket).file(filePath);
    
    // Check if file exists
    const [exists] = await file.exists();
    if (!exists) {
      throw new Error('File not found');
    }

    await file.delete();

    // Publish delete event
    await pubsub.topic(PUBSUB_TOPICS.ANALYTICS_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'MEDIA_DELETED',
        filePath,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'MEDIA_DELETED',
        file_path: filePath
      }
    });
  }

  async getFileMetadata(filePath: string): Promise<any> {
    const file = storage.bucket(this.config.bucket).file(filePath);
    const [metadata] = await file.getMetadata();
    return metadata;
  }

  async updateFileMetadata(filePath: string, metadata: Record<string, string>): Promise<void> {
    const file = storage.bucket(this.config.bucket).file(filePath);
    await file.setMetadata({ metadata });
  }

  async generateDownloadURL(filePath: string, expiresIn: number = 3600): Promise<string> {
    const file = storage.bucket(this.config.bucket).file(filePath);
    
    const [url] = await file.getSignedUrl({
      version: 'v4',
      action: 'read',
      expires: Date.now() + expiresIn * 1000,
    });

    return url;
  }

  async copyFile(sourcePath: string, destinationPath: string): Promise<void> {
    const sourceFile = storage.bucket(this.config.bucket).file(sourcePath);
    const destinationFile = storage.bucket(this.config.bucket).file(destinationPath);

    await sourceFile.copy(destinationFile);
  }

  async moveFile(sourcePath: string, destinationPath: string): Promise<void> {
    await this.copyFile(sourcePath, destinationPath);
    await this.deleteFile(sourcePath);
  }

  async listFiles(prefix: string, maxResults: number = 100): Promise<string[]> {
    const [files] = await storage.bucket(this.config.bucket).getFiles({
      prefix,
      maxResults
    });

    return files.map(file => file.name);
  }

  async getStorageUsage(userId?: string): Promise<{ total: number; count: number }> {
    let prefix = '';
    if (userId) {
      prefix = `users/${userId}/`;
    }

    const [files] = await storage.bucket(this.config.bucket).getFiles({ prefix });
    
    let totalSize = 0;
    for (const file of files) {
      const [metadata] = await file.getMetadata();
      totalSize += parseInt(metadata.size || '0');
    }

    return { total: totalSize, count: files.length };
  }

  private validateUpload(options: UploadOptions): void {
    // Check file size
    if (options.fileSize > this.config.maxFileSize) {
      throw new Error(`File size exceeds maximum allowed size of ${this.config.maxFileSize} bytes`);
    }

    // Check MIME type
    if (!this.config.allowedMimeTypes.includes(options.mimeType)) {
      throw new Error(`File type ${options.mimeType} is not allowed`);
    }
  }

  private generateFilePath(options: UploadOptions): string {
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 15);
    const extension = this.getFileExtension(options.mimeType);
    
    const folder = options.folder || 'uploads';
    const fileName = `${options.userId}_${timestamp}_${randomString}.${extension}`;
    
    return `${folder}/${options.userId}/${fileName}`;
  }

  private getFileExtension(mimeType: string): string {
    const extensions: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/gif': 'gif',
      'image/webp': 'webp',
      'video/mp4': 'mp4',
      'video/quicktime': 'mov',
      'video/x-msvideo': 'avi',
      'video/webm': 'webm',
      'application/pdf': 'pdf'
    };

    return extensions[mimeType] || 'bin';
  }

  async createBucketIfNotExists(): Promise<void> {
    try {
      const [exists] = await storage.bucket(this.config.bucket).exists();
      if (!exists) {
        await storage.createBucket(this.config.bucket, {
          location: 'us-central1',
          storageClass: 'STANDARD'
        });
        console.log(`Bucket ${this.config.bucket} created successfully`);
      }
    } catch (error) {
      console.error('Failed to create bucket:', error);
      throw error;
    }
  }

  async configureBucketCORS(): Promise<void> {
    const corsConfig = [
      {
        origin: ['https://yourdomain.com', 'http://localhost:3000'],
        method: ['GET', 'PUT', 'POST', 'DELETE', 'HEAD'],
        responseHeader: ['Content-Type', 'Content-Length', 'Authorization'],
        maxAgeSeconds: 3600,
      },
    ];

    await storage.bucket(this.config.bucket).setCorsConfiguration(corsConfig);
  }
}

export const gcpMediaService = new GCPMediaService();