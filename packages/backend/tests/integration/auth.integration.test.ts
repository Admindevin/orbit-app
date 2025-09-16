import request from 'supertest';
import express from 'express';
import { createServer } from '../../server';
import { getEnvironment } from '../../config/env';
import { userRepository } from '../../modules/v1/users/user.repository';
import { authRepository } from '../../modules/v1/auth/auth.repository';
import CryptoUtil from '../../utils/crypto.util';

jest.mock('../../modules/v1/users/user.repository');
jest.mock('../../modules/v1/auth/auth.repository');
jest.mock('../../utils/crypto.util');

describe('Auth Integration Tests', () => {
  let app: express.Application;
  const env = getEnvironment();

  beforeAll(async () => {
    app = await createServer();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/v1/auth/register', () => {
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

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(userData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('user');
      expect(response.body.data.user.email).toBe(userData.email);
    });

    it('should return error for duplicate email', async () => {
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

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(userData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('already registered');
    });
  });

  describe('POST /api/v1/auth/login', () => {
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

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send(loginData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('token');
      expect(response.body.data).toHaveProperty('user');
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

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send(loginData)
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Invalid credentials');
    });
  });

  describe('POST /api/v1/auth/logout', () => {
    it('should logout user successfully', async () => {
      const token = 'valid_token';
      const userId = 'user-123';

      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({ userId });
      (authRepository.invalidateSession as jest.Mock).mockResolvedValue(true);

      const response = await request(app)
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    it('should return error for invalid token', async () => {
      (CryptoUtil.verifyToken as jest.Mock).mockImplementation(() => {
        throw new Error('Invalid token');
      });

      const response = await request(app)
        .post('/api/v1/auth/logout')
        .set('Authorization', 'Bearer invalid_token')
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/v1/auth/refresh', () => {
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

      const response = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('token');
    });
  });
});