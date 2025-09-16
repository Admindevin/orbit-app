import { Strategy as JwtStrategy, ExtractJwt, StrategyOptions } from 'passport-jwt';
import { Strategy as LocalStrategy } from 'passport-local';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { Strategy as FacebookStrategy } from 'passport-facebook';
import { Strategy as TwitterStrategy } from 'passport-twitter';
import { Strategy as GitHubStrategy } from 'passport-github2';
import { Strategy as ApiKeyStrategy } from 'passport-headerapikey';
import passport from 'passport';
import { getEnvironment } from '../config/env';
import { authRepository } from '../modules/v1/auth/auth.repository';
import { userRepository } from '../modules/v1/users/user.repository';
import CryptoUtil from '../utils/crypto.util';

const env = getEnvironment();

export interface JwtPayload {
  userId: string;
  email: string;
  role: string;
  isVerified: boolean;
  iat?: number;
  exp?: number;
}

// JWT Strategy
export const configureJwtStrategy = (): void => {
  const options: StrategyOptions = {
    jwtFromRequest: ExtractJwt.fromExtractors([
      ExtractJwt.fromAuthHeaderAsBearerToken(),
      ExtractJwt.fromUrlQueryParameter('token'),
      (req) => {
        let token = null;
        if (req && req.cookies) {
          token = req.cookies['accessToken'];
        }
        return token;
      }
    ]),
    secretOrKey: env.JWT_SECRET,
    issuer: 'orbit-app',
    audience: 'orbit-app-users',
    passReqToCallback: true
  };

  passport.use(new JwtStrategy(options, async (req, payload: JwtPayload, done) => {
    try {
      // Check if token is blacklisted (optional - using Redis)
      const token = ExtractJwt.fromAuthHeaderAsBearerToken()(req);
      if (token) {
        // const isBlacklisted = await redisClient.get(`blacklist:${token}`);
        // if (isBlacklisted) {
        //   return done(null, false);
        // }
      }

      const user = await authRepository.findById(payload.userId);
      if (!user || !user.isActive) {
        return done(null, false);
      }

      return done(null, {
        userId: user.id,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified
      });
    } catch (error) {
      return done(error, false);
    }
  }));
};

// Local Strategy (Email/Password)
export const configureLocalStrategy = (): void => {
  passport.use(new LocalStrategy(
    {
      usernameField: 'email',
      passwordField: 'password',
      passReqToCallback: true
    },
    async (req, email, password, done) => {
      try {
        const user = await authRepository.findByEmail(email);
        if (!user || !user.isActive) {
          return done(null, false, { message: 'Invalid credentials' });
        }

        const isValidPassword = await CryptoUtil.comparePassword(password, user.passwordHash);
        if (!isValidPassword) {
          return done(null, false, { message: 'Invalid credentials' });
        }

        return done(null, {
          userId: user.id,
          email: user.email,
          role: user.role,
          isVerified: user.isVerified
        });
      } catch (error) {
        return done(error, false);
      }
    }
  ));
};

// Google OAuth Strategy
export const configureGoogleStrategy = (): void => {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    console.warn('Google OAuth credentials not configured');
    return;
  }

  passport.use(new GoogleStrategy(
    {
      clientID: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      callbackURL: `${env.API_URL}/api/v1/auth/google/callback`,
      passReqToCallback: true,
      scope: ['profile', 'email']
    },
    async (req, accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value;
        if (!email) {
          return done(new Error('Google account email not found'));
        }

        let user = await authRepository.findByEmail(email);
        
        if (!user) {
          // Create new user from Google profile
          user = await userRepository.createUser({
            email,
            firstName: profile.name?.givenName || '',
            lastName: profile.name?.familyName || '',
            isVerified: true,
            authProvider: 'google',
            providerId: profile.id
          });
        } else if (user.authProvider !== 'google') {
          return done(new Error('Email already registered with different provider'));
        }

        return done(null, {
          userId: user.id,
          email: user.email,
          role: user.role,
          isVerified: user.isVerified
        });
      } catch (error) {
        return done(error, false);
      }
    }
  ));
};

// Facebook OAuth Strategy
export const configureFacebookStrategy = (): void => {
  if (!env.FACEBOOK_APP_ID || !env.FACEBOOK_APP_SECRET) {
    console.warn('Facebook OAuth credentials not configured');
    return;
  }

  passport.use(new FacebookStrategy(
    {
      clientID: env.FACEBOOK_APP_ID,
      clientSecret: env.FACEBOOK_APP_SECRET,
      callbackURL: `${env.API_URL}/api/v1/auth/facebook/callback`,
      passReqToCallback: true,
      profileFields: ['id', 'emails', 'name']
    },
    async (req, accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value;
        if (!email) {
          return done(new Error('Facebook account email not found'));
        }

        let user = await authRepository.findByEmail(email);
        
        if (!user) {
          user = await userRepository.createUser({
            email,
            firstName: profile.name?.givenName || '',
            lastName: profile.name?.familyName || '',
            isVerified: true,
            authProvider: 'facebook',
            providerId: profile.id
          });
        } else if (user.authProvider !== 'facebook') {
          return done(new Error('Email already registered with different provider'));
        }

        return done(null, {
          userId: user.id,
          email: user.email,
          role: user.role,
          isVerified: user.isVerified
        });
      } catch (error) {
        return done(error, false);
      }
    }
  ));
};

// Twitter Strategy
export const configureTwitterStrategy = (): void => {
  if (!env.TWITTER_CONSUMER_KEY || !env.TWITTER_CONSUMER_SECRET) {
    console.warn('Twitter OAuth credentials not configured');
    return;
  }

  passport.use(new TwitterStrategy(
    {
      consumerKey: env.TWITTER_CONSUMER_KEY,
      consumerSecret: env.TWITTER_CONSUMER_SECRET,
      callbackURL: `${env.API_URL}/api/v1/auth/twitter/callback`,
      passReqToCallback: true,
      includeEmail: true
    },
    async (req, token, tokenSecret, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value;
        if (!email) {
          return done(new Error('Twitter account email not found'));
        }

        let user = await authRepository.findByEmail(email);
        
        if (!user) {
          user = await userRepository.createUser({
            email,
            firstName: profile.displayName,
            isVerified: true,
            authProvider: 'twitter',
            providerId: profile.id
          });
        } else if (user.authProvider !== 'twitter') {
          return done(new Error('Email already registered with different provider'));
        }

        return done(null, {
          userId: user.id,
          email: user.email,
          role: user.role,
          isVerified: user.isVerified
        });
      } catch (error) {
        return done(error, false);
      }
    }
  ));
};

// GitHub Strategy
export const configureGitHubStrategy = (): void => {
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    console.warn('GitHub OAuth credentials not configured');
    return;
  }

  passport.use(new GitHubStrategy(
    {
      clientID: env.GITHUB_CLIENT_ID,
      clientSecret: env.GITHUB_CLIENT_SECRET,
      callbackURL: `${env.API_URL}/api/v1/auth/github/callback`,
      passReqToCallback: true,
      scope: ['user:email']
    },
    async (req, accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value;
        if (!email) {
          return done(new Error('GitHub account email not found'));
        }

        let user = await authRepository.findByEmail(email);
        
        if (!user) {
          user = await userRepository.createUser({
            email,
            firstName: profile.displayName,
            isVerified: true,
            authProvider: 'github',
            providerId: profile.id
          });
        } else if (user.authProvider !== 'github') {
          return done(new Error('Email already registered with different provider'));
        }

        return done(null, {
          userId: user.id,
          email: user.email,
          role: user.role,
          isVerified: user.isVerified
        });
      } catch (error) {
        return done(error, false);
      }
    }
  ));
};

// API Key Strategy
export const configureApiKeyStrategy = (): void => {
  passport.use(new ApiKeyStrategy(
    { header: 'X-API-Key', prefix: '' },
    false,
    async (apiKey, done) => {
      try {
        // In a real implementation, you would validate the API key against a database
        // const apiKeyRecord = await apiKeyRepository.findByKey(apiKey);
        
        // if (!apiKeyRecord || !apiKeyRecord.isActive) {
        //   return done(null, false);
        // }
        
        // Update last used timestamp
        // await apiKeyRepository.updateLastUsed(apiKeyRecord.id);

        // For now, we'll use a simple validation
        if (apiKey === env.API_KEY) {
          return done(null, {
            userId: 'service-account',
            email: 'api@service.com',
            role: 'service',
            isVerified: true
          });
        }

        return done(null, false);
      } catch (error) {
        return done(error, false);
      }
    }
  ));
};

// Anonymous Strategy (for optional auth)
export const configureAnonymousStrategy = (): void => {
  passport.use('anonymous', new class extends passport.Strategy {
    name = 'anonymous';
    
    authenticate() {
      return this.success({
        userId: 'anonymous',
        email: 'anonymous@orbit.app',
        role: 'user',
        isVerified: false
      });
    }
  }());
};

// Initialize all strategies
export const initializeAuthStrategies = (): void => {
  configureJwtStrategy();
  configureLocalStrategy();
  configureGoogleStrategy();
  configureFacebookStrategy();
  configureTwitterStrategy();
  configureGitHubStrategy();
  configureApiKeyStrategy();
  configureAnonymousStrategy();

  // Serialize user for session
  passport.serializeUser((user: any, done) => {
    done(null, user.userId);
  });

  // Deserialize user from session
  passport.deserializeUser(async (userId: string, done) => {
    try {
      const user = await authRepository.findById(userId);
      if (!user || !user.isActive) {
        return done(null, false);
      }

      done(null, {
        userId: user.id,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified
      });
    } catch (error) {
      done(error, false);
    }
  });
};

// Strategy middleware functions
export const authenticateJwt = passport.authenticate('jwt', { session: false });
export const authenticateLocal = passport.authenticate('local', { session: false });
export const authenticateGoogle = passport.authenticate('google', { 
  session: false,
  scope: ['profile', 'email'] 
});
export const authenticateFacebook = passport.authenticate('facebook', { 
  session: false,
  scope: ['email'] 
});
export const authenticateTwitter = passport.authenticate('twitter', { session: false });
export const authenticateGitHub = passport.authenticate('github', { session: false, scope: ['user:email'] });
export const authenticateApiKey = passport.authenticate('headerapikey', { session: false });
export const authenticateAnonymous = passport.authenticate('anonymous', { session: false });

// Optional authentication middleware
export const optionalJwt = (req: any, res: any, next: any) => {
  passport.authenticate('jwt', { session: false }, (err, user, info) => {
    if (user) {
      req.user = user;
    }
    next();
  })(req, res, next);
};

// Check if user has required role
export const requireRole = (roles: string | string[]) => {
  const requiredRoles = Array.isArray(roles) ? roles : [roles];
  
  return (req: any, res: any, next: any) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required'
      });
    }

    if (!requiredRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions'
      });
    }

    next();
  };
};

// Check if user is verified
export const requireVerified = (req: any, res: any, next: any) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required'
    });
  }

  if (!req.user.isVerified) {
    return res.status(403).json({
      success: false,
      error: 'Email verification required',
      code: 'EMAIL_NOT_VERIFIED'
    });
  }

  next();
};

// Rate limiting for authentication attempts
export const authRateLimit = (req: any, res: any, next: any) => {
  // This would integrate with your rate limiting middleware
  // For now, just continue
  next();
};

export default passport;