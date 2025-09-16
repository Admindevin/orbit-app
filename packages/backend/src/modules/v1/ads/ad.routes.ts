import { Router } from 'express';
import { adController } from './ad.controller';
import { 
  adIdValidator, 
  createAdValidator, 
  updateAdValidator, 
  approveAdValidator,
  rejectAdValidator,
  recordConversionValidator,
  targetingValidator,
  paginationValidator
} from './ad.validator';
import { authenticate } from '../../../../middlewares/auth.middleware';
import { validate } from '../../../../middlewares/validation.middleware';
import { requireRole } from '../../../../middlewares/role.middleware';

const router = Router();

// Public routes
router.post('/:id/impression', validate(adIdValidator), adController.recordImpression);

// Protected routes (Advertisers)
router.use(authenticate);

router.post('/', validate(createAdValidator), adController.createAd);
router.get('/', validate(paginationValidator), adController.getAds);
router.get('/stats', adController.getAdvertiserStats);
router.get('/:id', validate(adIdValidator), adController.getAd);
router.put('/:id', validate(updateAdValidator), adController.updateAd);
router.post('/:id/pause', validate(adIdValidator), adController.pauseAd);
router.post('/:id/resume', validate(adIdValidator), adController.resumeAd);
router.delete('/:id', validate(adIdValidator), adController.deleteAd);
router.post('/:id/click', validate(adIdValidator), adController.recordClick);
router.post('/:id/conversion', validate(recordConversionValidator), adController.recordConversion);
router.get('/user/targeted', adController.getAdsForUser);

// Admin routes
router.use(requireRole('admin'));
router.post('/:id/approve', validate(approveAdValidator), adController.approveAd);
router.post('/:id/reject', validate(rejectAdValidator), adController.rejectAd);
router.get('/platform/stats', adController.getPlatformStats);

export default router;