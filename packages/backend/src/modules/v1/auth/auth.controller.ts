import { Request, Response } from 'express';
import { authService } from './auth.service';
import { asyncHandler } from '../../../../utils/asyncHandler';
import { ApiResponse } from '../../../../utils/response.util';
import { validationResult } from 'express-validator';

export class AuthController {
  register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const { username, email, password, firstName, lastName } = req.body;
    
    const user = await authService.register({
      username,
      email,
      password,
      firstName,
      lastName
    });

    ApiResponse.success(res, 'User registered successfully', { user }, 201);
  });

  login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const { emailOrUsername, password } = req.body;
    
    const result = await authService.login(emailOrUsername, password);
    
    // Set refresh token as HTTP-only cookie
    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
    });

    ApiResponse.success(res, 'Login successful', {
      user: result.user,
      token: result.token
    });
  });

  refreshToken = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const refreshToken = req.cookies.refreshToken || req.body.refreshToken;
    
    if (!refreshToken) {
      throw new Error('Refresh token required');
    }

    const tokens = await authService.refreshToken(refreshToken);

    // Set new refresh token as HTTP-only cookie
    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
    });

    ApiResponse.success(res, 'Token refreshed successfully', {
      accessToken: tokens.accessToken,
      expiresIn: tokens.expiresIn
    });
  });

  getProfile = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const user = await authService.getProfile(userId);
    ApiResponse.success(res, 'Profile retrieved successfully', { user });
  });

  updateProfile = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const userId = req.user?.userId;
    if (!userId) {
      throw new Error('User ID not found');
    }

    const user = await authService.updateProfile(userId, req.body);
    ApiResponse.success(res, 'Profile updated successfully', { user });
  });

  changePassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const userId = req.user?.userId;
    const { currentPassword, newPassword } = req.body;

    if (!userId) {
      throw new Error('User ID not found');
    }

    await authService.changePassword(userId, currentPassword, newPassword);
    ApiResponse.success(res, 'Password changed successfully');
  });

  deactivateAccount = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const userId = req.user?.userId;
    const { password } = req.body;

    if (!userId) {
      throw new Error('User ID not found');
    }

    await authService.deactivateAccount(userId, password);
    
    // Clear refresh token cookie
    res.clearCookie('refreshToken');
    
    ApiResponse.success(res, 'Account deactivated successfully');
  });

  generateAvatarUploadUrl = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const uploadUrl = await authService.generateAvatarUploadUrl(userId);
    ApiResponse.success(res, 'Upload URL generated successfully', { uploadUrl });
  });

  verifyEmail = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { token } = req.query;
    
    if (!token || typeof token !== 'string') {
      throw new Error('Verification token required');
    }

    await authService.verifyEmail(token);
    ApiResponse.success(res, 'Email verified successfully');
  });

  resendVerificationEmail = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const token = await authService.generateEmailVerificationToken(userId);
    
    // TODO: Send email with verification link
    // await emailService.sendVerificationEmail(user.email, token);
    
    ApiResponse.success(res, 'Verification email sent successfully');
  });

  forgotPassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const { email } = req.body;
    const token = await authService.generatePasswordResetToken(email);
    
    // TODO: Send email with reset link
    // await emailService.sendPasswordResetEmail(email, token);
    
    ApiResponse.success(res, 'Password reset instructions sent to your email');
  });

  resetPassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const { token, newPassword } = req.body;
    await authService.resetPassword(token, newPassword);
    
    ApiResponse.success(res, 'Password reset successfully');
  });

  logout = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    // Clear refresh token cookie
    res.clearCookie('refreshToken');
    
    ApiResponse.success(res, 'Logged out successfully');
  });
}

export const authController = new AuthController();