import jwt from 'jsonwebtoken';
import { IUser, User } from './auth.model';
import { AuthRepository, CreateUserData, UpdateUserData } from './auth.repository';
import { getEnvironment } from '../../../../config/env';
import { createPubSubClient, PUBSUB_TOPICS } from '../../../../config/pubsub.config';
import { createGCPStorageClient } from '../../../../config/gcp-storage.config';

const env = getEnvironment();
const authRepository = new AuthRepository();
const pubsub = createPubSubClient();
const storage = createGCPStorageClient();

export interface LoginResponse {
  user: IUser;
  token: string;
  refreshToken: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export class AuthService {
  async register(userData: CreateUserData): Promise<IUser> {
    // Check if user already exists
    const existingUser = await authRepository.findByEmailOrUsername(userData.email);
    if (existingUser) {
      throw new Error('User with this email or username already exists');
    }

    // Create user
    const user = await authRepository.createUser(userData);

    // Publish user created event
    await pubsub.topic(PUBSUB_TOPICS.USER_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'USER_CREATED',
        userId: user.id,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'USER_CREATED',
        user_id: user.id.toString()
      }
    });

    return user;
  }

  async login(emailOrUsername: string, password: string): Promise<LoginResponse> {
    const user = await authRepository.findByEmailOrUsername(emailOrUsername);
    if (!user) {
      throw new Error('Invalid credentials');
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      throw new Error('Invalid credentials');
    }

    // Check if user is active
    if (!user.isActive) {
      throw new Error('Account is deactivated');
    }

    // Update last login
    await authRepository.updateLastLogin(user.id);

    // Generate tokens
    const tokens = this.generateTokens(user);

    return {
      user,
      token: tokens.accessToken,
      refreshToken: tokens.refreshToken
    };
  }

  async refreshToken(refreshToken: string): Promise<AuthTokens> {
    try {
      const decoded = jwt.verify(refreshToken, env.JWT_SECRET) as { userId: string };
      const user = await authRepository.findById(decoded.userId);
      
      if (!user || !user.isActive) {
        throw new Error('Invalid refresh token');
      }

      return this.generateTokens(user);
    } catch (error) {
      throw new Error('Invalid refresh token');
    }
  }

  async getProfile(userId: string): Promise<IUser> {
    const user = await authRepository.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }
    return user;
  }

  async updateProfile(userId: string, updateData: UpdateUserData): Promise<IUser> {
    const user = await authRepository.updateUser(userId, updateData);
    
    // Publish profile updated event
    await pubsub.topic(PUBSUB_TOPICS.USER_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'PROFILE_UPDATED',
        userId: user.id,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'PROFILE_UPDATED',
        user_id: user.id.toString()
      }
    });

    return user;
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = await authRepository.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Verify current password
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      throw new Error('Current password is incorrect');
    }

    // Update password
    await authRepository.updatePassword(userId, newPassword);

    // Publish password changed event
    await pubsub.topic(PUBSUB_TOPICS.USER_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'PASSWORD_CHANGED',
        userId: user.id,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'PASSWORD_CHANGED',
        user_id: user.id.toString()
      }
    });
  }

  async deactivateAccount(userId: string, password: string): Promise<void> {
    const user = await authRepository.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      throw new Error('Password is incorrect');
    }

    // Deactivate account
    await authRepository.deactivateUser(userId);

    // Publish account deactivated event
    await pubsub.topic(PUBSUB_TOPICS.USER_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'ACCOUNT_DEACTIVATED',
        userId: user.id,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'ACCOUNT_DEACTIVATED',
        user_id: user.id.toString()
      }
    });
  }

  async generateAvatarUploadUrl(userId: string): Promise<string> {
    const bucket = storage.bucket(process.env.GCP_STORAGE_BUCKET || 'orbit-media-bucket');
    const fileName = `avatars/${userId}/${Date.now()}`;
    
    const [url] = await bucket.file(fileName).getSignedUrl({
      version: 'v4',
      action: 'write',
      expires: Date.now() + 15 * 60 * 1000, // 15 minutes
      contentType: 'image/*'
    });

    return url;
  }

  async verifyEmail(token: string): Promise<void> {
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as { userId: string };
      await authRepository.verifyEmail(decoded.userId);
    } catch (error) {
      throw new Error('Invalid verification token');
    }
  }

  async generateEmailVerificationToken(userId: string): Promise<string> {
    return jwt.sign({ userId }, env.JWT_SECRET, { expiresIn: '24h' });
  }

  async generatePasswordResetToken(email: string): Promise<string> {
    const user = await authRepository.findByEmail(email);
    if (!user) {
      throw new Error('User not found');
    }

    return jwt.sign({ userId: user.id, purpose: 'password_reset' }, env.JWT_SECRET, { 
      expiresIn: '1h' 
    });
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as { 
        userId: string; 
        purpose: string 
      };
      
      if (decoded.purpose !== 'password_reset') {
        throw new Error('Invalid token purpose');
      }

      await authRepository.updatePassword(decoded.userId, newPassword);

      // Publish password reset event
      await pubsub.topic(PUBSUB_TOPICS.USER_EVENTS).publishMessage({
        data: Buffer.from(JSON.stringify({
          type: 'PASSWORD_RESET',
          userId: decoded.userId,
          timestamp: new Date().toISOString()
        })),
        attributes: {
          event_type: 'PASSWORD_RESET',
          user_id: decoded.userId
        }
      });

    } catch (error) {
      throw new Error('Invalid reset token');
    }
  }

  private generateTokens(user: IUser): AuthTokens {
    const accessToken = jwt.sign(
      { 
        userId: user.id, 
        email: user.email,
        role: user.role 
      },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN }
    );

    const refreshToken = jwt.sign(
      { userId: user.id },
      env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    return {
      accessToken,
      refreshToken,
      expiresIn: 7 * 24 * 60 * 60 // 7 days in seconds
    };
  }
}

export const authService = new AuthService();