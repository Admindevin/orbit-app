import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { AuthService } from './auth.service';
import { AuthRepository } from './auth.repository';
import { User } from './auth.model';
import jwt from 'jsonwebtoken';
import { getEnvironment } from '../../../../config/env';

// Mock dependencies
jest.mock('./auth.repository');
jest.mock('../../../../config/env');
jest.mock('../../../../config/pubsub.config');
jest.mock('../../../../config/gcp-storage.config');

const env = getEnvironment();
const mockAuthRepository = new AuthRepository() as jest.Mocked<AuthRepository>;
const authService = new AuthService();

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      const userData = {
        username: 'testuser',
        email: 'test@example.com',
        password: 'Password123',
        firstName: 'Test',
        lastName: 'User'
      };

      const mockUser = {
        id: '1',
        ...userData,
        isVerified: false,
        isActive: true,
        role: 'user',
        preferences: {
          emailNotifications: true,
          pushNotifications: true,
          privacy: 'public',
          theme: 'auto'
        },
        socialLinks: {},
        stats: {
          postCount: 0,
          followerCount: 0,
          followingCount: 0,
          likeCount: 0
        },
        createdAt: new Date(),
        updatedAt: new Date(),
        comparePassword: jest.fn()
      };

      mockAuthRepository.findByEmailOrUsername.mockResolvedValue(null);
      mockAuthRepository.createUser.mockResolvedValue(mockUser as any);

      const result = await authService.register(userData);

      expect(result).toEqual(mockUser);
      expect(mockAuthRepository.findByEmailOrUsername).toHaveBeenCalledWith(userData.email);
      expect(mockAuthRepository.createUser).toHaveBeenCalledWith(userData);
    });

    it('should throw error if user already exists', async () => {
      const userData = {
        username: 'testuser',
        email: 'test@example.com',
        password: 'Password123',
        firstName: 'Test',
        lastName: 'User'
      };

      mockAuthRepository.findByEmailOrUsername.mockResolvedValue({} as any);

      await expect(authService.register(userData)).rejects.toThrow(
        'User with this email or username already exists'
      );
    });
  });

  describe('login', () => {
    it('should login user successfully', async () => {
      const credentials = {
        emailOrUsername: 'test@example.com',
        password: 'Password123'
      };

      const mockUser = {
        id: '1',
        username: 'testuser',
        email: 'test@example.com',
        password: 'hashedPassword',
        firstName: 'Test',
        lastName: 'User',
        isActive: true,
        comparePassword: jest.fn().mockResolvedValue(true)
      } as any;

      mockAuthRepository.findByEmailOrUsername.mockResolvedValue(mockUser);
      mockAuthRepository.updateLastLogin.mockResolvedValue();

      const result = await authService.login(credentials.emailOrUsername, credentials.password);

      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('token');
      expect(result).toHaveProperty('refreshToken');
      expect(mockAuthRepository.updateLastLogin).toHaveBeenCalledWith(mockUser.id);
    });

    it('should throw error for invalid credentials', async () => {
      mockAuthRepository.findByEmailOrUsername.mockResolvedValue(null);

      await expect(authService.login('test@example.com', 'wrongpassword')).rejects.toThrow(
        'Invalid credentials'
      );
    });

    it('should throw error for deactivated account', async () => {
      const mockUser = {
        id: '1',
        isActive: false,
        comparePassword: jest.fn().mockResolvedValue(true)
      } as any;

      mockAuthRepository.findByEmailOrUsername.mockResolvedValue(mockUser);

      await expect(authService.login('test@example.com', 'Password123')).rejects.toThrow(
        'Account is deactivated'
      );
    });
  });

  describe('refreshToken', () => {
    it('should refresh token successfully', async () => {
      const mockUser = {
        id: '1',
        isActive: true
      } as any;

      const refreshToken = jwt.sign({ userId: '1' }, env.JWT_SECRET);
      
      mockAuthRepository.findById.mockResolvedValue(mockUser);

      const result = await authService.refreshToken(refreshToken);

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result).toHaveProperty('expiresIn');
    });

    it('should throw error for invalid refresh token', async () => {
      await expect(authService.refreshToken('invalid-token')).rejects.toThrow(
        'Invalid refresh token'
      );
    });
  });

  describe('changePassword', () => {
    it('should change password successfully', async () => {
      const mockUser = {
        id: '1',
        comparePassword: jest.fn().mockResolvedValue(true)
      } as any;

      mockAuthRepository.findById.mockResolvedValue(mockUser);
      mockAuthRepository.updatePassword.mockResolvedValue();

      await authService.changePassword('1', 'oldPassword', 'newPassword123');

      expect(mockAuthRepository.updatePassword).toHaveBeenCalledWith('1', expect.any(String));
    });

    it('should throw error for incorrect current password', async () => {
      const mockUser = {
        id: '1',
        comparePassword: jest.fn().mockResolvedValue(false)
      } as any;

      mockAuthRepository.findById.mockResolvedValue(mockUser);

      await expect(
        authService.changePassword('1', 'wrongPassword', 'newPassword123')
      ).rejects.toThrow('Current password is incorrect');
    });
  });

  describe('generateTokens', () => {
    it('should generate valid JWT tokens', () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        role: 'user'
      } as any;

      const tokens = authService['generateTokens'](mockUser);

      expect(tokens.accessToken).toBeDefined();
      expect(tokens.refreshToken).toBeDefined();
      expect(tokens.expiresIn).toBe(7 * 24 * 60 * 60);

      // Verify tokens can be decoded
      const decodedAccess = jwt.verify(tokens.accessToken, env.JWT_SECRET);
      const decodedRefresh = jwt.verify(tokens.refreshToken, env.JWT_SECRET);

      expect(decodedAccess).toHaveProperty('userId', '1');
      expect(decodedRefresh).toHaveProperty('userId', '1');
    });
  });
});