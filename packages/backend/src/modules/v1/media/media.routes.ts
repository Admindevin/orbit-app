import { Router } from 'express';
import { mediaController } from './media.controller';
import { authenticate } from '../../../../middlewares/auth.middleware';
import { validate } from '../../../../middlewares/validation.middleware';
import { body, param } from 'express-validator';

const router = Router();

// Validation rules
const uploadURLValidator = [
  body('fileName').isString().notEmpty(),
  body('mimeType').isString().notEmpty(),
  body('fileSize').isInt({ min: 1, max: 100 * 1024 * 1024 }), // 100MB max
  body('folder').optional().isString(),
  body('isPublic').optional().isBoolean(),
  body('metadata').optional().isObject()
];

const filePathValidator = [
  body('filePath').isString().notEmpty()
];

const processMediaValidator = [
  body('filePath').isString().notEmpty(),
  body('options').optional().isObject()
];

const cdnURLValidator = [
  body('filePath').isString().notEmpty(),
  body('options').optional().isObject()
];

const downloadURLValidator = [
  body('filePath').isString().notEmpty(),
  body('expiresIn').optional().isInt({ min: 60, max: 86400 }) // 1 min to 24 hours
];

const purgeCacheValidator = [
  body('filePaths').isArray(),
  body('filePaths.*').isString().notEmpty()
];

const thumbnailValidator = [
  body('filePath').isString().notEmpty(),
  body('timeInSeconds').optional().isFloat({ min: 0 })
];

// Protected routes
router.use(authenticate);

router.post('/upload-url', validate(uploadURLValidator), mediaController.generateUploadURL);
router.post('/complete-upload', validate(filePathValidator), mediaController.completeUpload);
router.post('/process', validate(processMediaValidator), mediaController.processMedia);
router.post('/cdn-url', validate(cdnURLValidator), mediaController.generateCDNURL);
router.post('/download-url', validate(downloadURLValidator), mediaController.generateDownloadURL);
router.post('/purge-cache', validate(purgeCacheValidator), mediaController.purgeCDNCache);
router.post('/thumbnail', validate(thumbnailValidator), mediaController.generateThumbnail);
router.post('/validate/image', mediaController.validateImage);
router.post('/validate/video', mediaController.validateVideo);

router.get('/usage', mediaController.getStorageUsage);
router.get('/info/:filePath', mediaController.getMediaInfo);

router.delete('/:filePath', mediaController.deleteMedia);

export default router;