import { Request, Response } from 'express';
import { mediaService } from './media.service';
import { gcpMediaService } from './media.gcp';
import { cdnService } from './media.cdn';
import { asyncHandler } from '../../../../utils/asyncHandler';
import { ApiResponse } from '../../../../utils/response.util';
import { validationResult } from 'express-validator';

export class MediaController {
  generateUploadURL = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const userId = req.user?.userId;
    if (!userId) {
      throw new Error('User ID not found');
    }

    const { fileName, mimeType, fileSize, folder, isPublic, metadata } = req.body;
    
    const uploadURL = await gcpMediaService.generateUploadURL({
      userId,
      fileName,
      mimeType,
      fileSize,
      folder,
      isPublic,
      metadata
    });

    ApiResponse.success(res, 'Upload URL generated successfully', uploadURL);
  });

  completeUpload = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const { filePath } = req.body;
    const metadata = req.body.metadata || {};
    
    const result = await gcpMediaService.completeUpload(filePath, metadata);

    ApiResponse.success(res, 'Upload completed successfully', result);
  });

  processMedia = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const { filePath, options } = req.body;
    
    // Get file from GCS
    const file = gcpMediaService['storage'].bucket(gcpMediaService['config'].bucket).file(filePath);
    const [buffer] = await file.download();
    const [metadata] = await file.getMetadata();

    let result;
    if (metadata.contentType?.startsWith('image/')) {
      result = await mediaService.processImage(buffer, metadata.contentType, options);
    } else if (metadata.contentType?.startsWith('video/')) {
      result = await mediaService.processVideo(buffer, metadata.contentType, options);
    } else {
      throw new Error('Unsupported media type');
    }

    ApiResponse.success(res, 'Media processed successfully', result);
  });

  generateCDNURL = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const { filePath, options } = req.body;
    const userAgent = req.headers['user-agent'] || '';
    
    let cdnUrl: string;
    const metadata = await gcpMediaService.getFileMetadata(filePath);

    if (metadata.contentType?.startsWith('image/')) {
      const optimalFormat = cdnService.getOptimalFormat(userAgent);
      cdnUrl = cdnService.generateImageURL(filePath, {
        ...options,
        format: optimalFormat
      });
    } else if (metadata.contentType?.startsWith('video/')) {
      cdnUrl = cdnService.generateVideoURL(filePath, options);
    } else {
      cdnUrl = cdnService.generateImageURL(filePath, options);
    }

    ApiResponse.success(res, 'CDN URL generated successfully', { cdnUrl });
  });

  deleteMedia = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const { filePath } = req.params;
    
    await gcpMediaService.deleteFile(filePath);

    ApiResponse.success(res, 'Media deleted successfully');
  });

  getMediaInfo = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { filePath } = req.params;
    
    const info = await gcpMediaService.getFileMetadata(filePath);

    ApiResponse.success(res, 'Media info retrieved successfully', { info });
  });

  generateDownloadURL = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const { filePath } = req.body;
    const expiresIn = parseInt(req.body.expiresIn) || 3600;
    
    const downloadUrl = await gcpMediaService.generateDownloadURL(filePath, expiresIn);

    ApiResponse.success(res, 'Download URL generated successfully', { downloadUrl });
  });

  purgeCDNCache = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const { filePaths } = req.body;
    
    await cdnService.purgeCache(filePaths);

    ApiResponse.success(res, 'CDN cache purge initiated');
  });

  getStorageUsage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    
    const usage = await gcpMediaService.getStorageUsage(userId);

    ApiResponse.success(res, 'Storage usage retrieved successfully', { usage });
  });

  validateImage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const { fileBuffer } = req.body;
    
    if (!fileBuffer || !Buffer.isBuffer(fileBuffer)) {
      throw new Error('File buffer is required');
    }

    const result = await mediaService.validateImage(Buffer.from(fileBuffer));

    ApiResponse.success(res, 'Image validation completed', result);
  });

  validateVideo = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const { fileBuffer } = req.body;
    
    if (!fileBuffer || !Buffer.isBuffer(fileBuffer)) {
      throw new Error('File buffer is required');
    }

    const result = await mediaService.validateVideo(Buffer.from(fileBuffer));

    ApiResponse.success(res, 'Video validation completed', result);
  });

  generateThumbnail = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const { filePath, timeInSeconds } = req.body;
    
    // Get video file from GCS
    const file = gcpMediaService['storage'].bucket(gcpMediaService['config'].bucket).file(filePath);
    const [buffer] = await file.download();
    const [metadata] = await file.getMetadata();

    if (!metadata.contentType?.startsWith('video/')) {
      throw new Error('File is not a video');
    }

    const thumbnailBuffer = await mediaService.generateThumbnail(buffer, timeInSeconds || 1);

    // Upload thumbnail to GCS
    const thumbnailPath = `thumbnails/${filePath}_${timeInSeconds || 1}.jpg`;
    const thumbnailFile = gcpMediaService['storage'].bucket(gcpMediaService['config'].bucket).file(thumbnailPath);

    await thumbnailFile.save(thumbnailBuffer, {
      metadata: {
        contentType: 'image/jpeg',
        metadata: {
          originalVideo: filePath,
          thumbnailTime: timeInSeconds || 1,
          generatedAt: new Date().toISOString()
        }
      }
    });

    const cdnUrl = cdnService.generateImageURL(thumbnailPath);

    ApiResponse.success(res, 'Thumbnail generated successfully', {
      thumbnailUrl: cdnUrl,
      thumbnailPath
    });
  });
}

export const mediaController = new MediaController();