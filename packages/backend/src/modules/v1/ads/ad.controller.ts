import { Request, Response } from 'express';
import { adService } from './ad.service';
import { asyncHandler } from '../../../../utils/asyncHandler';
import { ApiResponse } from '../../../../utils/response.util';
import { validationResult } from 'express-validator';

export class AdController {
  createAd = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const advertiserId = req.user?.userId;
    const {
      title,
      description,
      type,
      media,
      destinationUrl,
      targeting,
      budget,
      schedule
    } = req.body;
    
    if (!advertiserId) {
      throw new Error('Advertiser ID not found');
    }

    const ad = await adService.createAd({
      advertiserId,
      title,
      description,
      type,
      media,
      destinationUrl,
      targeting,
      budget,
      schedule
    });

    ApiResponse.success(res, 'Ad created successfully', { ad }, 201);
  });

  getAd = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    
    const ad = await adService.getAdById(id);
    ApiResponse.success(res, 'Ad retrieved successfully', { ad });
  });

  getAds = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const advertiserId = req.user?.userId;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    
    if (!advertiserId) {
      throw new Error('Advertiser ID not found');
    }

    const ads = await adService.getAdsByAdvertiser(advertiserId, page, limit);
    ApiResponse.success(res, 'Ads retrieved successfully', { ads });
  });

  updateAd = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const advertiserId = req.user?.userId;
    const { id } = req.params;
    const updateData = req.body;
    
    if (!advertiserId) {
      throw new Error('Advertiser ID not found');
    }

    const ad = await adService.updateAd(id, advertiserId, updateData);
    ApiResponse.success(res, 'Ad updated successfully', { ad });
  });

  approveAd = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const adminId = req.user?.userId;
    const { id } = req.params;
    const { notes } = req.body;
    
    if (!adminId) {
      throw new Error('Admin ID not found');
    }

    const ad = await adService.approveAd(id, adminId, notes);
    ApiResponse.success(res, 'Ad approved successfully', { ad });
  });

  rejectAd = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const adminId = req.user?.userId;
    const { id } = req.params;
    const { reason } = req.body;
    
    if (!adminId) {
      throw new Error('Admin ID not found');
    }

    const ad = await adService.rejectAd(id, adminId, reason);
    ApiResponse.success(res, 'Ad rejected successfully', { ad });
  });

  pauseAd = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const advertiserId = req.user?.userId;
    const { id } = req.params;
    
    if (!advertiserId) {
      throw new Error('Advertiser ID not found');
    }

    const ad = await adService.pauseAd(id, advertiserId);
    ApiResponse.success(res, 'Ad paused successfully', { ad });
  });

  resumeAd = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const advertiserId = req.user?.userId;
    const { id } = req.params;
    
    if (!advertiserId) {
      throw new Error('Advertiser ID not found');
    }

    const ad = await adService.resumeAd(id, advertiserId);
    ApiResponse.success(res, 'Ad resumed successfully', { ad });
  });

  recordImpression = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    
    await adService.recordImpression(id);
    ApiResponse.success(res, 'Impression recorded successfully');
  });

  recordClick = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { id } = req.params;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const result = await adService.recordClick(id, userId);
    ApiResponse.success(res, 'Click recorded successfully', { result });
  });

  recordConversion = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { id } = req.params;
    const { revenue } = req.body;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    await adService.recordConversion(id, userId, revenue);
    ApiResponse.success(res, 'Conversion recorded successfully');
  });

  getAdsForUser = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const userProfile = req.body; // In real app, this would come from user profile
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const ads = await adService.getAdsForTargeting(userProfile);
    ApiResponse.success(res, 'Targeted ads retrieved', { ads });
  });

  getAdvertiserStats = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const advertiserId = req.user?.userId;
    
    if (!advertiserId) {
      throw new Error('Advertiser ID not found');
    }

    const stats = await adService.getAdvertiserStats(advertiserId);
    ApiResponse.success(res, 'Advertiser stats retrieved', { stats });
  });

  getPlatformStats = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const stats = await adService.getPlatformStats();
    ApiResponse.success(res, 'Platform stats retrieved', { stats });
  });

  deleteAd = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const advertiserId = req.user?.userId;
    const { id } = req.params;
    
    if (!advertiserId) {
      throw new Error('Advertiser ID not found');
    }

    const deleted = await adService.deleteAd(id, advertiserId);
    ApiResponse.success(res, 'Ad deleted successfully', { deleted });
  });
}

export const adController = new AdController();