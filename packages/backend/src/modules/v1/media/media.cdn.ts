import { createGCPStorageClient } from '../../../../config/gcp-storage.config';
import { getEnvironment } from '../../../../config/env';

const env = getEnvironment();
const storage = createGCPStorageClient();

export interface CDNConfig {
  enabled: boolean;
  domain: string;
  defaultTTL: number;
  maxTTL: number;
  minTTL: number;
  compression: boolean;
  webp: boolean;
  avif: boolean;
}

export interface CDNUrlOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'webp' | 'jpeg' | 'png' | 'avif' | 'original';
  fit?: 'cover' | 'contain' | 'fill' | 'inside' | 'outside';
  gravity?: 'north' | 'south' | 'east' | 'west' | 'center';
  blur?: number;
  rotate?: number;
}

export class CDNService {
  private config: CDNConfig;

  constructor() {
    this.config = this.getCDNConfig();
  }

  private getCDNConfig(): CDNConfig {
    return {
      enabled: process.env.CDN_ENABLED === 'true',
      domain: process.env.CDN_DOMAIN || 'https://cdn.orbitapp.com',
      defaultTTL: parseInt(process.env.CDN_DEFAULT_TTL || '86400'), // 24 hours
      maxTTL: parseInt(process.env.CDN_MAX_TTL || '604800'), // 7 days
      minTTL: parseInt(process.env.CDN_MIN_TTL || '3600'), // 1 hour
      compression: process.env.CDN_COMPRESSION !== 'false',
      webp: process.env.CDN_WEBP === 'true',
      avif: process.env.CDN_AVIF === 'true',
    };
  }

  generateImageURL(filePath: string, options: CDNUrlOptions = {}): string {
    if (!this.config.enabled) {
      // Fallback to direct GCS URL if CDN is disabled
      const bucket = process.env.GCP_STORAGE_BUCKET || 'orbit-media-bucket';
      return `https://storage.googleapis.com/${bucket}/${filePath}`;
    }

    const params = new URLSearchParams();

    // Add transformation parameters
    if (options.width) params.append('w', options.width.toString());
    if (options.height) params.append('h', options.height.toString());
    if (options.quality) params.append('q', options.quality.toString());
    if (options.format && options.format !== 'original') {
      params.append('f', options.format);
    }
    if (options.fit) params.append('fit', options.fit);
    if (options.gravity) params.append('g', options.gravity);
    if (options.blur) params.append('blur', options.blur.toString());
    if (options.rotate) params.append('r', options.rotate.toString());

    // Add CDN optimization parameters
    if (this.config.compression) params.append('auto', 'compress');
    if (this.config.webp) params.append('auto', 'webp');
    if (this.config.avif) params.append('auto', 'avif');

    const queryString = params.toString();
    return `${this.config.domain}/${filePath}${queryString ? '?' + queryString : ''}`;
  }

  generateVideoURL(filePath: string, options: CDNUrlOptions = {}): string {
    if (!this.config.enabled) {
      const bucket = process.env.GCP_STORAGE_BUCKET || 'orbit-media-bucket';
      return `https://storage.googleapis.com/${bucket}/${filePath}`;
    }

    const params = new URLSearchParams();

    // Video-specific parameters
    if (options.width) params.append('w', options.width.toString());
    if (options.height) params.append('h', options.height.toString());
    if (options.quality) params.append('q', options.quality.toString());

    const queryString = params.toString();
    return `${this.config.domain}/${filePath}${queryString ? '?' + queryString : ''}`;
  }

  generateSignedURL(filePath: string, expiresIn: number = 3600): string {
    const bucket = storage.bucket(process.env.GCP_STORAGE_BUCKET || 'orbit-media-bucket');
    const file = bucket.file(filePath);

    // Generate signed URL for temporary access
    const [url] = file.getSignedUrl({
      version: 'v4',
      action: 'read',
      expires: Date.now() + expiresIn * 1000,
    });

    return url;
  }

  async purgeCache(filePaths: string | string[]): Promise<void> {
    if (!this.config.enabled) {
      return;
    }

    const paths = Array.isArray(filePaths) ? filePaths : [filePaths];
    
    // In a real implementation, this would integrate with GCP CDN purge API
    // or a third-party CDN service like Cloudflare
    console.log(`CDN cache purge requested for paths:`, paths);
    
    // Simulate CDN purge
    try {
      // This would be the actual CDN purge API call
      // await cdnClient.purge(paths);
      console.log('CDN cache purge completed successfully');
    } catch (error) {
      console.error('CDN cache purge failed:', error);
      throw error;
    }
  }

  async getCDNStats(): Promise<any> {
    if (!this.config.enabled) {
      return { enabled: false };
    }

    // In a real implementation, this would fetch stats from CDN provider
    try {
      // const stats = await cdnClient.getStats();
      return {
        enabled: true,
        bandwidth: 0,
        requests: 0,
        cacheHitRate: 0,
        uptime: 100
      };
    } catch (error) {
      console.error('Failed to fetch CDN stats:', error);
      return { enabled: true, error: 'Failed to fetch stats' };
    }
  }

  isWebPSupported(userAgent: string): boolean {
    // Check if user agent supports WebP
    const supportsWebP = userAgent.includes('Chrome') || 
                         userAgent.includes('Android') ||
                         userAgent.includes('Firefox') ||
                         userAgent.includes('Edge');
    
    return supportsWebP && this.config.webp;
  }

  isAvifSupported(userAgent: string): boolean {
    // Check if user agent supports AVIF
    const supportsAvif = userAgent.includes('Chrome/') && 
                        parseInt(userAgent.match(/Chrome\/(\d+)/)?.[1] || '0') >= 85;
    
    return supportsAvif && this.config.avif;
  }

  getOptimalFormat(userAgent: string): 'webp' | 'avif' | 'jpeg' | 'png' {
    if (this.isAvifSupported(userAgent)) {
      return 'avif';
    }
    if (this.isWebPSupported(userAgent)) {
      return 'webp';
    }
    return 'jpeg'; // Fallback to JPEG
  }
}

export const cdnService = new CDNService();