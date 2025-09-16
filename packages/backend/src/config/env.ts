import * as dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

export interface Environment {
  NODE_ENV: 'development' | 'production' | 'test';
  PORT: number;
  API_PREFIX: string;
  CLIENT_URL: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  COOKIE_SECRET: string;
  RATE_LIMIT_WINDOW_MS: number;
  RATE_LIMIT_MAX_REQUESTS: number;
}

export const getEnvironment = (): Environment => {
  const requiredEnvVars = [
    'NODE_ENV',
    'JWT_SECRET',
    'COOKIE_SECRET',
  ];

  const missingEnvVars = requiredEnvVars.filter(envVar => !process.env[envVar]);

  if (missingEnvVars.length > 0) {
    throw new Error(`Missing required environment variables: ${missingEnvVars.join(', ')}`);
  }

  return {
    NODE_ENV: (process.env.NODE_ENV as 'development' | 'production' | 'test') || 'development',
    PORT: parseInt(process.env.PORT || '3000'),
    API_PREFIX: process.env.API_PREFIX || '/api/v1',
    CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:3001',
    JWT_SECRET: process.env.JWT_SECRET,
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
    COOKIE_SECRET: process.env.COOKIE_SECRET,
    RATE_LIMIT_WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
    RATE_LIMIT_MAX_REQUESTS: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
  };
};

// Environment validation
export const validateEnvironment = (): void => {
  const env = getEnvironment();

  if (env.NODE_ENV === 'production') {
    if (env.JWT_SECRET === 'your_super_secret_jwt_key') {
      throw new Error('You must change the default JWT secret in production');
    }

    if (env.COOKIE_SECRET === 'your_cookie_secret') {
      throw new Error('You must change the default cookie secret in production');
    }
  }
};

// Environment-specific configuration
export const isDevelopment = (): boolean => getEnvironment().NODE_ENV === 'development';
export const isProduction = (): boolean => getEnvironment().NODE_ENV === 'production';
export const isTest = (): boolean => getEnvironment().NODE_ENV === 'test';

// Feature flags
export const FEATURE_FLAGS = {
  ENABLE_GRAPHQL: process.env.ENABLE_GRAPHQL === 'true',
  ENABLE_SOCKET_IO: process.env.ENABLE_SOCKET_IO !== 'false', // enabled by default
  ENABLE_RATE_LIMITING: process.env.ENABLE_RATE_LIMITING !== 'false', // enabled by default
  ENABLE_CACHING: process.env.ENABLE_CACHING === 'true',
  ENABLE_ANALYTICS: process.env.ENABLE_ANALYTICS === 'true',
} as const;