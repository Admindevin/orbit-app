import { S3Client, S3ClientConfig } from '@aws-sdk/client-s3';

export interface S3Config {
  region: string;
  bucketName: string;
  accessKeyId?: string;
  secretAccessKey?: string;
  endpoint?: string;
  forcePathStyle?: boolean;
  maxRetries: number;
}

export const getS3Config = (): S3Config => ({
  region: process.env.S3_REGION || 'us-east-1',
  bucketName: process.env.S3_BUCKET_NAME || 'orbit-media-bucket',
  accessKeyId: process.env.AWS_ACCESS_KEY_ID || undefined,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || undefined,
  endpoint: process.env.S3_ENDPOINT || undefined,
  forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
  maxRetries: parseInt(process.env.S3_MAX_RETRIES || '3'),
});

export const createS3Client = (): S3Client => {
  const config = getS3Config();
  const clientConfig: S3ClientConfig = {
    region: config.region,
    maxAttempts: config.maxRetries,
  };

  if (config.accessKeyId && config.secretAccessKey) {
    clientConfig.credentials = {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    };
  }

  if (config.endpoint) {
    clientConfig.endpoint = config.endpoint;
    clientConfig.forcePathStyle = config.forcePathStyle;
  }

  return new S3Client(clientConfig);
};

// S3 Bucket folders for Orbit App
export const S3_FOLDERS = {
  USER_AVATARS: 'avatars',
  POST_MEDIA: 'posts',
  STORY_MEDIA: 'stories',
  AD_MEDIA: 'ads',
  TEMP_UPLOADS: 'temp',
} as const;

// Presigned URL expiration times
export const PRESIGNED_URL_EXPIRY = {
  AVATAR_UPLOAD: 300, // 5 minutes
  POST_MEDIA_UPLOAD: 900, // 15 minutes
  MEDIA_DOWNLOAD: 3600, // 1 hour
} as const;

// Allowed MIME types
export const ALLOWED_MIME_TYPES = {
  IMAGE: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  VIDEO: ['video/mp4', 'video/quicktime', 'video/x-msvideo'],
  DOCUMENT: ['application/pdf'],
} as const;

// Maximum file sizes (in bytes)
export const MAX_FILE_SIZES = {
  AVATAR: 5 * 1024 * 1024, // 5MB
  POST_IMAGE: 10 * 1024 * 1024, // 10MB
  POST_VIDEO: 100 * 1024 * 1024, // 100MB
  STORY: 15 * 1024 * 1024, // 15MB
} as const;