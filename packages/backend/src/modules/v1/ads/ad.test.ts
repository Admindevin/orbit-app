import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { AdService } from './ad.service';
import { AdRepository } from './ad.repository';
import { authRepository } from '../auth/auth.repository';
import { AdType, AdStatus } from './ad.model';

// Mock dependencies
jest.mock('./ad.repository');
jest.mock('../auth/auth.repository');
jest.mock('../../../../config/pubsub.config');

const mockAdRepository = new AdRepository() as jest.Mocked<AdRepository>;
const mockAuthRepository = authRepository as jest.Mocked<typeof authRepository>;
const adService = new AdService();

describe('AdService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createAd', () => {
    it('should create an ad successfully', async () => {
      const adData = {
        advertiserId: 'advertiser123',
        title: 'Test Ad',
        description: 'Test description',
        type: 'IMAGE' as AdType,
        media: { images: ['image1.jpg'] },
        destinationUrl: 'https://example.com',
        targeting: {},
        budget: { total: 100, daily: 10, currency: 'USD' },
        schedule: { startDate: new Date() }
      };

      const mockAdvertiser = { id: 'advertiser123', isActive: true } as any;
      const mockAd = { id: 'ad123', ...adData } as any;

      mockAuthRepository.findById.mockResolvedValue(mockAdvertiser);
      mockAdRepository.createAd.mockResolvedValue(mockAd);

      const result = await adService.createAd(adData);

      expect(result).toEqual(mockAd);
      expect(mockAdRepository.createAd).toHaveBeenCalledWith(adData);
    });

    it('should throw error if advertiser not found', async () => {
      mockAuthRepository.findById.mockResolvedValue(null);

      await expect(
        adService.createAd({
          advertiserId: 'invalid',
          title: 'Test',
          description: 'Test',
          type: 'IMAGE',
          media: { images: [] },
          destinationUrl: 'https://example.com',
          targeting: {},
          budget: { total: 100, daily: 10, currency: 'USD' },
          schedule: { startDate: new Date() }
        })
      ).rejects.toThrow('Advertiser not found or inactive');
    });
  });

  describe('getAdById', () => {
    it('should get ad by id successfully', async () => {
      const adId = 'ad123';
      const mockAd = { id: adId, title: 'Test Ad' } as any;

      mockAdRepository.findById.mockResolvedValue(mockAd);

      const result = await adService.getAdById(adId);

      expect(result).toEqual(mockAd);
      expect(mockAdRepository.findById).toHaveBeenCalledWith(adId);
    });

    it('should throw error if ad not found', async () => {
      mockAdRepository.findById.mockResolvedValue(null);

      await expect(adService.getAdById('invalid')).rejects.toThrow('Ad not found');
    });
  });

  describe('approveAd', () => {
    it('should approve ad successfully', async () => {
      const adId = 'ad123';
      const adminId = 'admin123';
      const mockAd = { id: adId, status: 'PENDING' } as any;

      mockAdRepository.findById.mockResolvedValue(mockAd);
      mockAdRepository.updateAdStatus.mockResolvedValue(mockAd);

      const result = await adService.approveAd(adId, adminId);

      expect(result).toEqual(mockAd);
      expect(mockAdRepository.updateAdStatus).toHaveBeenCalledWith(adId, 'APPROVED', undefined);
    });

    it('should throw error if ad not in pending status', async () => {
      const mockAd = { id: 'ad123', status: 'APPROVED' } as any;

      mockAdRepository.findById.mockResolvedValue(mockAd);

      await expect(adService.approveAd('ad123', 'admin123')).rejects.toThrow('Ad is not in pending status');
    });
  });

  describe('recordImpression', () => {
    it('should record impression successfully', async () => {
      const adId = 'ad123';
      const mockAd = { id: adId, status: 'ACTIVE', is_active: true } as any;

      mockAdRepository.findById.mockResolvedValue(mockAd);
      mockAdRepository.recordImpression.mockResolvedValue();

      await adService.recordImpression(adId);

      expect(mockAdRepository.recordImpression).toHaveBeenCalledWith(adId);
    });

    it('should throw error if ad not active', async () => {
      const mockAd = { id: 'ad123', status: 'PAUSED', is_active: false } as any;

      mockAdRepository.findById.mockResolvedValue(mockAd);

      await expect(adService.recordImpression('ad123')).rejects.toThrow('Ad not available for impressions');
    });
  });

  describe('recordClick', () => {
    it('should record click successfully', async () => {
      const adId = 'ad123';
      const userId = 'user123';
      const mockAd = { id: adId, status: 'ACTIVE', is_active: true, metrics: { ctr: 2 } } as any;

      mockAdRepository.findById.mockResolvedValue(mockAd);
      mockAdRepository.recordClick.mockResolvedValue();

      const result = await adService.recordClick(adId, userId);

      expect(result).toHaveProperty('ad');
      expect(result).toHaveProperty('cost');
      expect(mockAdRepository.recordClick).toHaveBeenCalledWith(adId, expect.any(Number));
    });
  });

  describe('getAdsForTargeting', () => {
    it('should get targeted ads for user', async () => {
      const userProfile = {
        age: 25,
        gender: 'male',
        location: 'New York',
        interests: ['technology', 'sports']
      };

      const mockAds = [
        { id: 'ad1', title: 'Test Ad 1' },
        { id: 'ad2', title: 'Test Ad 2' }
      ] as any[];

      mockAdRepository.getActiveAdsForTargeting.mockResolvedValue(mockAds);

      const result = await adService.getAdsForTargeting(userProfile);

      expect(result).toEqual(mockAds);
      expect(mockAdRepository.getActiveAdsForTargeting).toHaveBeenCalled();
    });
  });

  describe('getAdvertiserStats', () => {
    it('should get advertiser stats', async () => {
      const advertiserId = 'advertiser123';
      const mockStats = [
        { status: 'ACTIVE', count: 5, total_spent: 1000 }
      ];

      mockAdRepository.getAdvertiserStats.mockResolvedValue(mockStats);

      const result = await adService.getAdvertiserStats(advertiserId);

      expect(result).toEqual(mockStats);
      expect(mockAdRepository.getAdvertiserStats).toHaveBeenCalledWith(advertiserId);
    });
  });
});