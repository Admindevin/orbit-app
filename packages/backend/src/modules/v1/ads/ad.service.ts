import { IAd, AdType, AdStatus, AdTargeting } from './ad.model';
import { AdRepository, CreateAdData, UpdateAdData } from './ad.repository';
import { createPubSubClient, PUBSUB_TOPICS } from '../../../../config/pubsub.config';
import { authRepository } from '../auth/auth.repository';

const adRepository = new AdRepository();
const pubsub = createPubSubClient();

export interface AdResponse extends IAd {
  advertiser?: {
    id: string;
    username: string;
    companyName?: string;
    email: string;
  };
}

export interface AdDeliveryResult {
  ad: IAd;
  cost: number;
  timestamp: Date;
}

export class AdService {
  async createAd(adData: CreateAdData): Promise<IAd> {
    // Verify advertiser exists and has permission
    const advertiser = await authRepository.findById(adData.advertiserId);
    if (!advertiser || !advertiser.isActive) {
      throw new Error('Advertiser not found or inactive');
    }

    // Check if advertiser has enough balance (would integrate with payment system)
    const hasSufficientBalance = await this.checkAdvertiserBalance(adData.advertiserId, adData.budget.total);
    if (!hasSufficientBalance) {
      throw new Error('Insufficient advertising balance');
    }

    // Validate targeting parameters
    this.validateTargeting(adData.targeting);

    const ad = await adRepository.createAd(adData);

    // Publish ad created event
    await pubsub.topic(PUBSUB_TOPICS.ANALYTICS_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'AD_CREATED',
        adId: ad.id,
        advertiserId: adData.advertiserId,
        budget: adData.budget.total,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'AD_CREATED',
        advertiser_id: adData.advertiserId
      }
    });

    return ad;
  }

  async getAdById(id: string): Promise<AdResponse> {
    const ad = await adRepository.findById(id);
    if (!ad) {
      throw new Error('Ad not found');
    }

    return this.enrichAdWithAdvertiser(ad);
  }

  async getAdsByAdvertiser(advertiserId: string, page: number = 1, limit: number = 20): Promise<AdResponse[]> {
    const ads = await adRepository.findByAdvertiserId(advertiserId, page, limit);
    return ads.map(ad => this.enrichAdWithAdvertiser(ad));
  }

  async getAdsByFilter(filter: any, page: number = 1, limit: number = 20): Promise<AdResponse[]> {
    const ads = await adRepository.findByFilter(filter, page, limit);
    return ads.map(ad => this.enrichAdWithAdvertiser(ad));
  }

  async updateAd(id: string, advertiserId: string, updateData: UpdateAdData): Promise<IAd> {
    const ad = await adRepository.findById(id);
    if (!ad) {
      throw new Error('Ad not found');
    }

    // Check ownership
    if (ad.advertiser_id !== advertiserId) {
      throw new Error('Not authorized to update this ad');
    }

    // Cannot update approved/active ads certain fields
    if (ad.status === 'APPROVED' || ad.status === 'ACTIVE') {
      const allowedFields = ['status', 'destinationUrl'];
      const updateFields = Object.keys(updateData);
      const invalidFields = updateFields.filter(field => !allowedFields.includes(field));
      
      if (invalidFields.length > 0) {
        throw new Error('Cannot update certain fields for approved/active ads');
      }
    }

    const updatedAd = await adRepository.updateAd(id, updateData);

    // Publish ad updated event
    await pubsub.topic(PUBSUB_TOPICS.ANALYTICS_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'AD_UPDATED',
        adId: id,
        advertiserId,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'AD_UPDATED',
        advertiser_id: advertiserId
      }
    });

    return updatedAd;
  }

  async approveAd(id: string, adminId: string, notes?: string): Promise<IAd> {
    const ad = await adRepository.findById(id);
    if (!ad) {
      throw new Error('Ad not found');
    }

    if (ad.status !== 'PENDING') {
      throw new Error('Ad is not in pending status');
    }

    const approvedAd = await adRepository.updateAdStatus(id, 'APPROVED', notes);

    // Activate the ad if schedule allows
    if (this.shouldActivateAd(approvedAd)) {
      await adRepository.updateAdStatus(id, 'ACTIVE');
    }

    // Publish ad approved event
    await pubsub.topic(PUBSUB_TOPICS.ANALYTICS_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'AD_APPROVED',
        adId: id,
        adminId,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'AD_APPROVED',
        admin_id: adminId
      }
    });

    return approvedAd;
  }

  async rejectAd(id: string, adminId: string, reason: string): Promise<IAd> {
    const ad = await adRepository.findById(id);
    if (!ad) {
      throw new Error('Ad not found');
    }

    if (ad.status !== 'PENDING') {
      throw new Error('Ad is not in pending status');
    }

    const rejectedAd = await adRepository.updateAdStatus(id, 'REJECTED', reason);

    // Publish ad rejected event
    await pubsub.topic(PUBSUB_TOPICS.ANALYTICS_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'AD_REJECTED',
        adId: id,
        adminId,
        reason,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'AD_REJECTED',
        admin_id: adminId
      }
    });

    return rejectedAd;
  }

  async pauseAd(id: string, advertiserId: string): Promise<IAd> {
    const ad = await adRepository.findById(id);
    if (!ad) {
      throw new Error('Ad not found');
    }

    // Check ownership
    if (ad.advertiser_id !== advertiserId) {
      throw new Error('Not authorized to pause this ad');
    }

    if (ad.status !== 'ACTIVE') {
      throw new Error('Ad is not active');
    }

    const pausedAd = await adRepository.updateAdStatus(id, 'PAUSED');

    // Publish ad paused event
    await pubsub.topic(PUBSUB_TOPICS.ANALYTICS_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'AD_PAUSED',
        adId: id,
        advertiserId,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'AD_PAUSED',
        advertiser_id: advertiserId
      }
    });

    return pausedAd;
  }

  async resumeAd(id: string, advertiserId: string): Promise<IAd> {
    const ad = await adRepository.findById(id);
    if (!ad) {
      throw new Error('Ad not found');
    }

    // Check ownership
    if (ad.advertiser_id !== advertiserId) {
      throw new Error('Not authorized to resume this ad');
    }

    if (ad.status !== 'PAUSED') {
      throw new Error('Ad is not paused');
    }

    const resumedAd = await adRepository.updateAdStatus(id, 'ACTIVE');

    // Publish ad resumed event
    await pubsub.topic(PUBSUB_TOPICS.ANALYTICS_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'AD_RESUMED',
        adId: id,
        advertiserId,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'AD_RESUMED',
        advertiser_id: advertiserId
      }
    });

    return resumedAd;
  }

  async recordImpression(adId: string): Promise<void> {
    const ad = await adRepository.findById(adId);
    if (!ad || ad.status !== 'ACTIVE' || !ad.is_active) {
      throw new Error('Ad not available for impressions');
    }

    await adRepository.recordImpression(adId);

    // Publish impression event
    await pubsub.topic(PUBSUB_TOPICS.ANALYTICS_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'AD_IMPRESSION',
        adId,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'AD_IMPRESSION',
        ad_id: adId
      }
    });
  }

  async recordClick(adId: string, userId: string): Promise<AdDeliveryResult> {
    const ad = await adRepository.findById(adId);
    if (!ad || ad.status !== 'ACTIVE' || !ad.is_active) {
      throw new Error('Ad not available for clicks');
    }

    // Calculate cost (could be based on CPC bidding)
    const cost = this.calculateClickCost(ad);

    await adRepository.recordClick(adId, cost);

    // Publish click event
    await pubsub.topic(PUBSUB_TOPICS.ANALYTICS_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'AD_CLICK',
        adId,
        userId,
        cost,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'AD_CLICK',
        ad_id: adId,
        user_id: userId
      }
    });

    return {
      ad,
      cost,
      timestamp: new Date()
    };
  }

  async recordConversion(adId: string, userId: string, revenue: number = 0): Promise<void> {
    const ad = await adRepository.findById(adId);
    if (!ad) {
      throw new Error('Ad not found');
    }

    await adRepository.recordConversion(adId);

    // Publish conversion event
    await pubsub.topic(PUBSUB_TOPICS.ANALYTICS_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'AD_CONVERSION',
        adId,
        userId,
        revenue,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'AD_CONVERSION',
        ad_id: adId,
        user_id: userId
      }
    });
  }

  async getAdsForTargeting(userProfile: any): Promise<IAd[]> {
    const targeting: Partial<AdTargeting> = {
      ageRange: userProfile.age ? { 
        min: userProfile.age - 5, 
        max: userProfile.age + 5 
      } : undefined,
      genders: userProfile.gender ? [userProfile.gender] : undefined,
      locations: userProfile.location ? [userProfile.location] : undefined,
      interests: userProfile.interests || [],
      behaviors: userProfile.behaviors || []
    };

    return adRepository.getActiveAdsForTargeting(targeting);
  }

  async getAdvertiserStats(advertiserId: string): Promise<any> {
    return adRepository.getAdvertiserStats(advertiserId);
  }

  async getPlatformStats(): Promise<any> {
    return adRepository.getPlatformStats();
  }

  async deleteAd(id: string, advertiserId: string): Promise<boolean> {
    const ad = await adRepository.findById(id);
    if (!ad) {
      throw new Error('Ad not found');
    }

    // Check ownership
    if (ad.advertiser_id !== advertiserId) {
      throw new Error('Not authorized to delete this ad');
    }

    if (ad.status === 'ACTIVE') {
      throw new Error('Cannot delete active ad');
    }

    const deleted = await adRepository.deleteAd(id);

    if (deleted) {
      // Publish ad deleted event
      await pubsub.topic(PUBSUB_TOPICS.ANALYTICS_EVENTS).publishMessage({
        data: Buffer.from(JSON.stringify({
          type: 'AD_DELETED',
          adId: id,
          advertiserId,
          timestamp: new Date().toISOString()
        })),
        attributes: {
          event_type: 'AD_DELETED',
          advertiser_id: advertiserId
        }
      });
    }

    return deleted;
  }

  private enrichAdWithAdvertiser(ad: any): AdResponse {
    return {
      ...ad,
      advertiser: ad.advertiser_id ? {
        id: ad.advertiser_id,
        username: ad.username,
        companyName: ad.company_name,
        email: ad.email
      } : undefined
    };
  }

  private async checkAdvertiserBalance(advertiserId: string, amount: number): Promise<boolean> {
    // In a real implementation, this would check the advertiser's balance
    // For now, assume all advertisers have sufficient balance
    return true;
  }

  private validateTargeting(targeting: AdTargeting): void {
    if (targeting.ageRange) {
      if (targeting.ageRange.min < 13) {
        throw new Error('Minimum age must be at least 13');
      }
      if (targeting.ageRange.max > 100) {
        throw new Error('Maximum age must be at most 100');
      }
      if (targeting.ageRange.min > targeting.ageRange.max) {
        throw new Error('Minimum age cannot be greater than maximum age');
      }
    }

    if (targeting.genders && targeting.genders.length > 0) {
      const validGenders = ['male', 'female', 'other'];
      targeting.genders.forEach(gender => {
        if (!validGenders.includes(gender.toLowerCase())) {
          throw new Error(`Invalid gender: ${gender}`);
        }
      });
    }
  }

  private shouldActivateAd(ad: IAd): boolean {
    const now = new Date();
    return ad.schedule.startDate <= now && 
           (!ad.schedule.endDate || ad.schedule.endDate >= now);
  }

  private calculateClickCost(ad: IAd): number {
    // Simple CPC calculation - in real implementation, this would use bidding system
    const baseCPC = 0.50; // $0.50 base CPC
    const qualityMultiplier = Math.max(0.5, Math.min(2.0, ad.metrics.ctr / 2)); // Based on CTR
    return baseCPC * qualityMultiplier;
  }

  async processScheduledAds(): Promise<void> {
    // This would be called by a cron job to activate/deactivate ads based on schedule
    const now = new Date();
    
    // Activate ads that should be active
    const adsToActivate = await adRepository.findByFilter({
      status: 'APPROVED',
      isActive: false
    });

    for (const ad of adsToActivate) {
      if (this.shouldActivateAd(ad)) {
        await adRepository.updateAdStatus(ad.id, 'ACTIVE');
      }
    }

    // Deactivate ads that should be inactive
    const adsToDeactivate = await adRepository.findByFilter({
      status: 'ACTIVE',
      isActive: true
    });

    for (const ad of adsToDeactivate) {
      if (!this.shouldActivateAd(ad)) {
        await adRepository.updateAdStatus(ad.id, 'PAUSED');
      }
    }

    // Complete ads that have exhausted budget
    const exhaustedAds = await adRepository.findByFilter({
      status: 'ACTIVE',
      isActive: true
    });

    for (const ad of exhaustedAds) {
      if (ad.budget.spent >= ad.budget.total) {
        await adRepository.updateAdStatus(ad.id, 'COMPLETED');
      }
    }
  }
}

export const adService = new AdService();