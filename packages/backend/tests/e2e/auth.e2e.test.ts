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

describe('Auth E2E Tests', () => {
  let app: express.Application;
  const env = getEnvironment();

  beforeAll(async () => {
    app = await createServer();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('User Registration and Login Flow', () => {
    it('should complete full registration and login flow', async () => {
      // Step 1: Register new user
      const userData = {
        email: 'e2e-test@example.com',
        password: 'Password123!',
        firstName: 'E2E',
        lastName: 'Test'
      };

      (userRepository.findByEmail as jest.Mock).mockResolvedValue(null);
      (CryptoUtil.hashPassword as jest.Mock).mockResolvedValue('hashed_password');
      (userRepository.createUser as jest.Mock).mockResolvedValue({
        id: 'e2e-user-123',
        ...userData,
        passwordHash: 'hashed_password',
        isActive: true,
        isVerified: false
      });

      const registerResponse = await request(app)
        .post('/api/v1/auth/register')
        .send(userData)
        .expect(201);

      expect(registerResponse.body.success).toBe(true);
      expect(registerResponse.body.data.user.email).toBe(userData.email);

      // Step 2: Login with registered credentials
      (userRepository.findByEmail as jest.Mock).mockResolvedValue({
        id: 'e2e-user-123',
        email: userData.email,
        passwordHash: 'hashed_password',
        isActive: true,
        isVerified: false
      });

      (CryptoUtil.comparePassword as jest.Mock).mockResolvedValue(true);
      (CryptoUtil.generateToken as jest.Mock).mockReturnValue('e2e-jwt-token');
      (authRepository.createSession as jest.Mock).mockResolvedValue({});

      const loginResponse = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: userData.email,
          password: userData.password
        })
        .expect(200);

      expect(loginResponse.body.success).toBe(true);
      expect(loginResponse.body.data.token).toBe('e2e-jwt-token');

      const authToken = loginResponse.body.data.token;

      // Step 3: Access protected route with token
      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({
        userId: 'e2e-user-123',
        email: userData.email
      });

      (userRepository.findById as jest.Mock).mockResolvedValue({
        id: 'e2e-user-123',
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        isActive: true
      });

      const profileResponse = await request(app)
        .get('/api/v1/users/e2e-user-123')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(profileResponse.body.success).toBe(true);
      expect(profileResponse.body.data.user.firstName).toBe(userData.firstName);

      // Step 4: Logout
      (authRepository.invalidateSession as jest.Mock).mockResolvedValue(true);

      const logoutResponse = await request(app)
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(logoutResponse.body.success).toBe(true);

      // Step 5: Try to access protected route after logout
      (CryptoUtil.verifyToken as jest.Mock).mockImplementation(() => {
        throw new Error('Token invalidated');
      });

      const protectedResponse = await request(app)
        .get('/api/v1/users/e2e-user-123')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(401);

      expect(protectedResponse.body.success).toBe(false);
    });
  });

  describe('Password Reset Flow', () => {
    it('should complete password reset flow', async () => {
      const userData = {
        email: 'reset-test@example.com',
        password: 'OldPassword123!'
      };

      // Step 1: Request password reset
      (userRepository.findByEmail as jest.Mock).mockResolvedValue({
        id: 'reset-user-123',
        email: userData.email,
        isActive: true
      });

      (CryptoUtil.generatePasswordResetToken as jest.Mock).mockReturnValue('reset-token-123');

      const resetRequestResponse = await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({ email: userData.email })
        .expect(200);

      expect(resetRequestResponse.body.success).toBe(true);

      // Step 2: Reset password with token
      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({
        userId: 'reset-user-123',
        type: 'password_reset'
      });

      (CryptoUtil.hashPassword as jest.Mock).mockResolvedValue('new_hashed_password');
      (userRepository.updatePassword as jest.Mock).mockResolvedValue(true);

      const resetResponse = await request(app)
        .post('/api/v1/auth/reset-password')
        .send({
          token: 'reset-token-123',
          newPassword: 'NewPassword123!'
        })
        .expect(200);

      expect(resetResponse.body.success).toBe(true);

      // Step 3: Login with new password
      (userRepository.findByEmail as jest.Mock).mockResolvedValue({
        id: 'reset-user-123',
        email: userData.email,
        passwordHash: 'new_hashed_password',
        isActive: true
      });

      (CryptoUtil.comparePassword as jest.Mock).mockResolvedValue(true);
      (CryptoUtil.generateToken as jest.Mock).mockReturnValue('new-jwt-token');
      (authRepository.createSession as jest.Mock).mockResolvedValue({});

      const loginResponse = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: userData.email,
          password: 'NewPassword123!'
        })
        .expect(200);

      expect(loginResponse.body.success).toBe(true);
    });
  });

  describe('Email Verification Flow', () => {
    it('should complete email verification flow', async () => {
      const userData = {
        email: 'verify-test@example.com',
        password: 'Password123!'
      };

      // Register user
      (userRepository.findByEmail as jest.Mock).mockResolvedValue(null);
      (CryptoUtil.hashPassword as jest.Mock).mockResolvedValue('hashed_password');
      (userRepository.createUser as jest.Mock).mockResolvedValue({
        id: 'verify-user-123',
        ...userData,
        passwordHash: 'hashed_password',
        isActive: true,
        isVerified: false
      });

      await request(app)
        .post('/api/v1/auth/register')
        .send(userData)
        .expect(201);

      // Step 1: Request verification email
      (userRepository.findByEmail as jest.Mock).mockResolvedValue({
        id: 'verify-user-123',
        email: userData.email,
        isVerified: false
      });

      (CryptoUtil.generateEmailVerificationToken as jest.Mock).mockReturnValue('verify-token-123');

      const verifyRequestResponse = await request(app)
        .post('/api/v1/auth/send-verification')
        .send({ email: userData.email })
        .expect(200);

      expect(verifyRequestResponse.body.success).toBe(true);

      // Step 2: Verify email with token
      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({
        userId: 'verify-user-123',
        type: 'email_verification'
      });

      (userRepository.verifyEmail as jest.Mock).mockResolvedValue(true);

      const verifyResponse = await request(app)
        .post('/api/v1/auth/verify-email')
        .send({ token: 'verify-token-123' })
        .expect(200);

      expect(verifyResponse.body.success).toBe(true);

      // Step 3: Check that user is now verified
      (userRepository.findById as jest.Mock).mockResolvedValue({
        id: 'verify-user-123',
        email: userData.email,
        isVerified: true
      });

      const userResponse = await request(app)
        .get('/api/v1/users/verify-user-123')
        .expect(200);

      expect(userResponse.body.success).toBe(true);
      expect(userResponse.body.data.user.isVerified).toBe(true);
    });
  });
});