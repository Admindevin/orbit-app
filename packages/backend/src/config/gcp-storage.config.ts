import { Storage, StorageOptions } from '@google-cloud/storage';

export interface GCPStorageConfig {
  projectId: string;
  bucketName: string;
  keyFilename?: string;
  credentials?: {
    client_email: string;
    private_key: string;
  };
  maxRetries: number;
}

export const getGCPStorageConfig = (): GCPStorageConfig => ({
  projectId: process.env.GCP_PROJECT_ID || 'your-project-id',
  bucketName: process.env.GCP_STORAGE_BUCKET || 'orbit-media-bucket',
  keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS || undefined,
  credentials: process.env.GCP_STORAGE_CREDENTIALS 
    ? JSON.parse(process.env.GCP_STORAGE_CREDENTIALS)
    : undefined,
  maxRetries: parseInt(process.env.GCP_STORAGE_MAX_RETRIES || '3'),
});

export const createGCPStorageClient = (): Storage => {
  const config = getGCPStorageConfig();
  const storageOptions: StorageOptions = {
    projectId: config.projectId,
    maxRetries: config.maxRetries,
  };

  if (config.keyFilename) {
    storageOptions.keyFilename = config.keyFilename;
  } else if (config.credentials) {
    storageOptions.credentials = config.credentials;
  }

  return new Storage(storageOptions);
};

// GCS Bucket folders for Orbit App
export const GCS_FOLDERS = {
  USER_AVATARS: 'avatars',
  POST_MEDIA: 'posts',
  STORY_MEDIA: 'stories',
  AD_MEDIA: 'ads',
  TEMP_UPLOADS: 'temp',
} as const;

// Signed URL expiration times
export const SIGNED_URL_EXPIRY = {
  UPLOAD: 15 * 60, // 15 minutes
  DOWNLOAD: 60 * 60, // 1 hour
  LONG_LIVED: 7 * 24 * 60 * 60, // 7 days
} as const;

// Storage classes
export const STORAGE_CLASSES = {
  STANDARD: 'STANDARD',
  NEARLINE: 'NEARLINE',
  COLDLINE: 'COLDLINE',
  ARCHIVE: 'ARCHIVE',
} as const;

// Cache control settings
export const CACHE_CONTROL = {
  AVATARS: 'public, max-age=3600, must-revalidate',
  POST_MEDIA: 'public, max-age=86400, immutable',
  STATIC_ASSETS: 'public, max-age=31536000, immutable',
} as const;

// CORS configuration for GCS bucket
export const CORS_CONFIG = [
  {
    origin: ['https://yourdomain.com', 'http://localhost:3000'],
    method: ['GET', 'PUT', 'POST', 'DELETE', 'HEAD'],
    responseHeader: ['Content-Type', 'Content-Length', 'Authorization'],
    maxAgeSeconds: 3600,
  },
];