import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getEnvironment } from '../config/env';
import { authRepository } from '../modules/v1/auth/auth.repository';

const env = getEnvironment();

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    email: string;
    role: string;
    isVerified: boolean;
  };
}

export const authenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ 
        success: false, 
        error: 'Access token required' 
      });
      return;
    }

    const token = authHeader.substring(7);

    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as {
        userId: string;
        email: string;
        role: string;
        isVerified: boolean;
      };

      // Verify user still exists and is active
      const user = await authRepository.findById(decoded.userId);
      if (!user || !user.isActive) {
        res.status(401).json({ 
          success: false, 
          error: 'User account is inactive or deleted' 
        });
        return;
      }

      req.user = {
        userId: decoded.userId,
        email: decoded.email,
        role: decoded.role,
        isVerified: decoded.isVerified
      };

      next();
    } catch (jwtError) {
      if (jwtError instanceof jwt.TokenExpiredError) {
        res.status(401).json({ 
          success: false, 
          error: 'Token expired',
          code: 'TOKEN_EXPIRED'
        });
        return;
      }

      if (jwtError instanceof jwt.JsonWebTokenError) {
        res.status(401).json({ 
          success: false, 
          error: 'Invalid token',
          code: 'INVALID_TOKEN'
        });
        return;
      }

      throw jwtError;
    }
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Authentication failed' 
    });
  }
};

export const optionalAuthenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next();
      return;
    }

    const token = authHeader.substring(7);

    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as {
        userId: string;
        email: string;
        role: string;
        isVerified: boolean;
      };

      const user = await authRepository.findById(decoded.userId);
      if (user && user.isActive) {
        req.user = {
          userId: decoded.userId,
          email: decoded.email,
          role: decoded.role,
          isVerified: decoded.isVerified
        };
      }

      next();
    } catch (error) {
      next();
    }
  } catch (error) {
    console.error('Optional authentication error:', error);
    next();
  }
};

export const requireRole = (allowedRoles: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ 
        success: false, 
        error: 'Authentication required' 
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ 
        success: false, 
        error: 'Insufficient permissions' 
      });
      return;
    }

    next();
  };
};

export const requireVerified = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    res.status(401).json({ 
      success: false, 
      error: 'Authentication required' 
    });
    return;
  }

  if (!req.user.isVerified) {
    res.status(403).json({ 
      success: false, 
      error: 'Email verification required',
      code: 'EMAIL_NOT_VERIFIED'
    });
    return;
  }

  next();
};

export const requireScope = (requiredScopes: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ 
        success: false, 
        error: 'Authentication required' 
      });
      return;
    }

    const userScopes = ['read', 'write', 'basic'];
    const hasRequiredScopes = requiredScopes.every(scope => 
      userScopes.includes(scope)
    );

    if (!hasRequiredScopes) {
      res.status(403).json({ 
        success: false, 
        error: 'Insufficient scopes',
        code: 'INSUFFICIENT_SCOPES'
      });
      return;
    }

    next();
  };
};

export const rateLimitedAuth = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  next();
};

export const refreshTokenMiddleware = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const refreshToken = req.cookies.refreshToken || req.body.refreshToken;

  if (!refreshToken) {
    res.status(401).json({ 
      success: false, 
      error: 'Refresh token required' 
    });
    return;
  }

  try {
    const decoded = jwt.verify(refreshToken, env.JWT_SECRET) as { userId: string };
    
    const user = await authRepository.findById(decoded.userId);
    if (!user || !user.isActive) {
      res.status(401).json({ 
        success: false, 
        error: 'Invalid refresh token' 
      });
      return;
    }

    const newAccessToken = jwt.sign(
      { 
        userId: user.id, 
        email: user.email,
        role: user.role,
        isVerified: user.isVerified
      },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN }
    );

    res.locals.newAccessToken = newAccessToken;
    next();
  } catch (error) {
    res.status(401).json({ 
      success: false, 
      error: 'Invalid refresh token' 
    });
  }
};

export const authenticateApiKey = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const apiKey = req.headers['x-api-key'] || req.query.apiKey;

  if (!apiKey) {
    res.status(401).json({ 
      success: false, 
      error: 'API key required' 
    });
    return;
  }

  try {
    const isValidApiKey = await validateApiKey(apiKey as string);
    
    if (!isValidApiKey) {
      res.status(401).json({ 
        success: false, 
        error: 'Invalid API key' 
      });
      return;
    }

    req.user = {
      userId: 'service-account',
      email: 'api@service.com',
      role: 'service',
      isVerified: true
    };

    next();
  } catch (error) {
    console.error('API key authentication error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Authentication failed' 
    });
  }
};

async function validateApiKey(apiKey: string): Promise<boolean> {
  return apiKey === process.env.API_KEY;
}

export const authenticateWebhook = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  const webhookSecret = req.headers['x-webhook-secret'];
  
  if (!webhookSecret || webhookSecret !== process.env.WEBHOOK_SECRET) {
    res.status(401).json({ 
      success: false, 
      error: 'Invalid webhook secret' 
    });
    return;
  }

  req.user = {
    userId: 'webhook-service',
    email: 'webhook@service.com',
    role: 'service',
    isVerified: true
  };

  next();
};

export const csrfProtection = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    next();
    return;
  }

  const csrfToken = req.headers['x-csrf-token'] || req.body._csrf;
  const sessionToken = req.cookies['csrf-token'];

  if (!csrfToken || !sessionToken || csrfToken !== sessionToken) {
    res.status(403).json({ 
      success: false, 
      error: 'Invalid CSRF token' 
    });
    return;
  }

  next();
};

export const authCors = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  res.header('Access-Control-Allow-Origin', process.env.CLIENT_URL || 'http://localhost:3000');
  res.header('Access-Control-Allow-Credentials', 'true');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization, X-API-Key');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
    return;
  }

  next();
};

export const checkTokenBlacklist = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const token = req.headers.authorization?.substring(7);
  
  if (!token) {
    next();
    return;
  }

  const isBlacklisted = await checkRedisBlacklist(token);
  
  if (isBlacklisted) {
    res.status(401).json({ 
      success: false, 
      error: 'Token revoked' 
    });
    return;
  }

  next();
};

async function checkRedisBlacklist(token: string): Promise<boolean> {
  return false;
}

export const logAuthAttempt = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  const ip = req.ip || req.connection.remoteAddress;
  const userAgent = req.get('User-Agent');
  const endpoint = req.originalUrl;

  console.log(`Auth attempt: IP=${ip}, Endpoint=${endpoint}, User-Agent=${userAgent}`);

  next();
};

export const validatePasswordStrength = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const { password } = req.body;

  if (!password) {
    res.status(400).json({ 
      success: false, 
      error: 'Password is required' 
    });
    return;
  }

  if (password.length < 8) {
    res.status(400).json({ 
      success: false, 
      error: 'Password must be at least 8 characters long' 
    });
    return;
  }

  if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
    res.status(400).json({ 
      success: false, 
      error: 'Password must contain at least one lowercase letter, one uppercase letter, and one number' 
    });
    return;
  }

  next();
};