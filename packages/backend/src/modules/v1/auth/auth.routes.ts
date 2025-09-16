import { Router } from 'express';
import { authController } from './auth.controller';
import { 
  registerValidator, 
  loginValidator, 
  changePasswordValidator, 
  updateProfileValidator, 
  deactivateAccountValidator, 
  forgotPasswordValidator, 
  resetPasswordValidator 
} from './auth.validator';
import { authenticate } from '../../../../middlewares/auth.middleware';
import { validate } from '../../../../middlewares/validation.middleware';

const router = Router();

// Public routes
router.post('/register', validate(registerValidator), authController.register);
router.post('/login', validate(loginValidator), authController.login);
router.post('/refresh-token', authController.refreshToken);
router.get('/verify-email', authController.verifyEmail);
router.post('/forgot-password', validate(forgotPasswordValidator), authController.forgotPassword);
router.post('/reset-password', validate(resetPasswordValidator), authController.resetPassword);

// Protected routes
router.use(authenticate);
router.get('/profile', authController.getProfile);
router.put('/profile', validate(updateProfileValidator), authController.updateProfile);
router.post('/change-password', validate(changePasswordValidator), authController.changePassword);
router.post('/deactivate', validate(deactivateAccountValidator), authController.deactivateAccount);
router.get('/avatar-upload-url', authController.generateAvatarUploadUrl);
router.post('/resend-verification', authController.resendVerificationEmail);
router.post('/logout', authController.logout);

export default router;