import { AuthService } from '../../modules/v1/auth/auth.service';
import { authRepository } from '../../modules/v1/auth/auth.repository';
import { userRepository } from '../../modules/v1/users/user.repository';
import { logger } from '../../logger/logger';
import CryptoUtil from '../../utils/crypto.util';

jest.mock('../../modules/v1/auth/auth.repository');
jest.mock('../../modules/v1/users/user.repository');
jest.mock('../../logger/logger');
jest.mock('../../utils/crypto.util');

describe('AuthService', () => {
  let authService: AuthService;

  beforeEach(() => {
    authService = new AuthService();
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'Password123!',
        firstName: 'Test',
        lastName: 'User'
      };

      (userRepository.findByEmail as jest.Mock).mockResolvedValue(null);
      (CryptoUtil.hashPassword as jest.Mock).mockResolvedValue('hashed_password');
      (userRepository.createUser as jest.Mock).mockResolvedValue({
        id: 'user-123',
        ...userData,
        passwordHash: 'hashed_password'
      });

      const result = await authService.register(userData);

      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('id');
      expect(userRepository.createUser).toHaveBeenCalledWith(expect.objectContaining({
        email: userData.email,
        passwordHash: 'hashed_password'
      }));
    });

    it('should return error if email already exists', async () => {
      const userData = {
        email: 'existing@example.com',
        password: 'Password123!',
        firstName: 'Test',
        lastName: 'User'
      };

      (userRepository.findByEmail as jest.Mock).mockResolvedValue({
        id: 'existing-user',
        email: userData.email
      });

      const result = await authService.register(userData);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Email already registered');
    });

    it('should validate password strength', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'weak',
        firstName: 'Test',
        lastName: 'User'
      };

      const result = await authService.register(userData);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Password must contain');
    });
  });

  describe('login', () => {
    it('should login user successfully', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'Password123!'
      };

      const mockUser = {
        id: 'user-123',
        email: loginData.email,
        passwordHash: 'hashed_password',
        isActive: true,
        isVerified: true
      };

      (userRepository.findByEmail as jest.Mock).mockResolvedValue(mockUser);
      (CryptoUtil.comparePassword as jest.Mock).mockResolvedValue(true);
      (CryptoUtil.generateToken as jest.Mock).mockReturnValue('jwt_token');
      (authRepository.createSession as jest.Mock).mockResolvedValue({});

      const result = await authService.login(loginData);

      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('token');
      expect(CryptoUtil.comparePassword).toHaveBeenCalledWith(
        loginData.password,
        mockUser.passwordHash
      );
    });

    it('should return error for invalid credentials', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'wrong_password'
      };

      const mockUser = {
        id: 'user-123',
        email: loginData.email,
        passwordHash: 'hashed_password',
        isActive: true
      };

      (userRepository.findByEmail as jest.Mock).mockResolvedValue(mockUser);
      (CryptoUtil.comparePassword as jest.Mock).mockResolvedValue(false);

      const result = await authService.login(loginData);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid credentials');
    });

    it('should return error for inactive user', async () => {
      const loginData = {
        email: 'inactive@example.com',
        password: 'Password123!'
      };

      const mockUser = {
        id: 'user-123',
        email: loginData.email,
        passwordHash: 'hashed_password',
        isActive: false
      };

      (userRepository.findByEmail as jest.Mock).mockResolvedValue(mockUser);

      const result = await authService.login(loginData);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Account is inactive');
    });
  });

  describe('logout', () => {
    it('should logout user successfully', async () => {
      const token = 'valid_token';
      const userId = 'user-123';

      (authRepository.invalidateSession as jest.Mock).mockResolvedValue(true);

      const result = await authService.logout(token, userId);

      expect(result.success).toBe(true);
      expect(authRepository.invalidateSession).toHaveBeenCalledWith(token, userId);
    });

    it('should handle logout errors', async () => {
      const token = 'valid_token';
      const userId = 'user-123';

      (authRepository.invalidateSession as jest.Mock).mockRejectedValue(
        new Error('Database error')
      );

      const result = await authService.logout(token, userId);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Logout failed');
    });
  });

  describe('refreshToken', () => {
    it('should refresh token successfully', async () => {
      const refreshToken = 'valid_refresh_token';
      const userId = 'user-123';

      const mockUser = {
        id: userId,
        email: 'test@example.com',
        isActive: true,
        isVerified: true
      };

      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({ userId });
      (userRepository.findById as jest.Mock).mockResolvedValue(mockUser);
      (CryptoUtil.generateToken as jest.Mock).mockReturnValue('new_jwt_token');

      const result = await authService.refreshToken(refreshToken);

      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('token');
    });

    it('should return error for invalid refresh token', async () => {
      const refreshToken = 'invalid_token';

      (CryptoUtil.verifyToken as jest.Mock).mockImplementation(() => {
        throw new Error('Invalid token');
      });

      const result = await authService.refreshToken(refreshToken);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid refresh token');
    });
  });
});