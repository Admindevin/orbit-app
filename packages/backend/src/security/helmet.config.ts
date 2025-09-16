import { HelmetOptions } from 'helmet';
import { getEnvironment } from '../config/env';

const env = getEnvironment();

// Main Helmet configuration
export const helmetOptions: HelmetOptions = {
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: [
        "'self'",
        "'unsafe-inline'",
        "https://fonts.googleapis.com",
        "https://cdnjs.cloudflare.com"
      ],
      fontSrc: [
        "'self'",
        "https://fonts.gstatic.com",
        "https://cdnjs.cloudflare.com"
      ],
      scriptSrc: [
        "'self'",
        "'unsafe-inline'",
        "'unsafe-eval'",
        "https://cdnjs.cloudflare.com",
        "https://www.google.com",
        "https://www.gstatic.com"
      ],
      imgSrc: [
        "'self'",
        "data:",
        "blob:",
        "https:",
        "http:"
      ],
      connectSrc: [
        "'self'",
        "https://api.orbit-app.com",
        "wss://api.orbit-app.com",
        "https://*.googleapis.com",
        "https://*.gstatic.com"
      ],
      frameSrc: [
        "'self'",
        "https://www.google.com",
        "https://accounts.google.com"
      ],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameAncestors: ["'self'"],
      formAction: ["'self'"],
      upgradeInsecureRequests: env.NODE_ENV === 'production' ? [] : null
    }
  },

  crossOriginEmbedderPolicy: false,

  crossOriginOpenerPolicy: { policy: 'same-origin' },

  crossOriginResourcePolicy: { policy: 'same-site' },

  dnsPrefetchControl: { allow: false },

  frameguard: { action: 'deny' },

  hidePoweredBy: true,

  hsts: {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: true
  },

  ieNoOpen: true,

  noSniff: true,

  permittedCrossDomainPolicies: { permittedPolicies: 'none' },

  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },

  xssFilter: true
};

// API-specific Helmet configuration (less restrictive)
export const apiHelmetOptions: HelmetOptions = {
  contentSecurityPolicy: false, // Disable for APIs
  crossOriginEmbedderPolicy: false,
  crossOriginOpenerPolicy: false,
  crossOriginResourcePolicy: false,
  dnsPrefetchControl: { allow: false },
  frameguard: false,
  hidePoweredBy: true,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  },
  ieNoOpen: true,
  noSniff: true,
  permittedCrossDomainPolicies: false,
  referrerPolicy: { policy: 'no-referrer' },
  xssFilter: false
};

// Development Helmet configuration (more permissive)
export const developmentHelmetOptions: HelmetOptions = {
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https:", "http:"],
      fontSrc: ["'self'", "https:", "http:", "data:"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https:", "http:"],
      imgSrc: ["'self'", "data:", "blob:", "https:", "http:"],
      connectSrc: ["'self'", "https:", "http:", "ws:", "wss:"],
      frameSrc: ["'self'", "https:", "http:"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'", "https:", "http:"],
      frameAncestors: ["'self'"],
      formAction: ["'self'"]
    }
  },
  crossOriginEmbedderPolicy: false,
  crossOriginOpenerPolicy: false,
  crossOriginResourcePolicy: false,
  dnsPrefetchControl: { allow: true },
  frameguard: false,
  hidePoweredBy: true,
  hsts: false,
  ieNoOpen: true,
  noSniff: true,
  permittedCrossDomainPolicies: false,
  referrerPolicy: false,
  xssFilter: false
};

// Static assets Helmet configuration
export const staticHelmetOptions: HelmetOptions = {
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
  crossOriginOpenerPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  dnsPrefetchControl: { allow: false },
  frameguard: false,
  hidePoweredBy: true,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  },
  ieNoOpen: true,
  noSniff: true,
  permittedCrossDomainPolicies: false,
  referrerPolicy: { policy: 'same-origin' },
  xssFilter: false
};

// Webhook Helmet configuration
export const webhookHelmetOptions: HelmetOptions = {
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
  crossOriginOpenerPolicy: false,
  crossOriginResourcePolicy: false,
  dnsPrefetchControl: { allow: false },
  frameguard: false,
  hidePoweredBy: true,
  hsts: false,
  ieNoOpen: true,
  noSniff: true,
  permittedCrossDomainPolicies: false,
  referrerPolicy: false,
  xssFilter: false
};

// Dynamic Helmet configuration based on environment and route
export const getHelmetConfig = (req: any): HelmetOptions => {
  const path = req.path;
  const isDevelopment = env.NODE_ENV === 'development';
  const isApiRoute = path.startsWith('/api/');
  const isStaticRoute = path.startsWith('/static/') || path.startsWith('/uploads/');
  const isWebhookRoute = path.startsWith('/webhooks/');

  if (isDevelopment) {
    return developmentHelmetOptions;
  }

  if (isWebhookRoute) {
    return webhookHelmetOptions;
  }

  if (isStaticRoute) {
    return staticHelmetOptions;
  }

  if (isApiRoute) {
    return apiHelmetOptions;
  }

  return helmetOptions;
};

// Security headers middleware
export const securityHeaders = (req: any, res: any, next: any) => {
  const config = getHelmetConfig(req);

  // Set security headers
  if (config.hidePoweredBy) {
    res.removeHeader('X-Powered-By');
  }

  if (config.xssFilter) {
    res.setHeader('X-XSS-Protection', '1; mode=block');
  }

  if (config.noSniff) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
  }

  if (config.ieNoOpen) {
    res.setHeader('X-Download-Options', 'noopen');
  }

  if (config.frameguard) {
    res.setHeader('X-Frame-Options', 'DENY');
  }

  if (config.referrerPolicy) {
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  }

  if (config.permittedCrossDomainPolicies) {
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  }

  if (config.crossOriginOpenerPolicy) {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  }

  if (config.crossOriginResourcePolicy) {
    res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  }

  if (config.crossOriginEmbedderPolicy) {
    res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
  }

  if (config.dnsPrefetchControl) {
    res.setHeader('X-DNS-Prefetch-Control', 'off');
  }

  // HSTS header (only for HTTPS)
  if (config.hsts && req.secure) {
    res.setHeader(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains; preload'
    );
  }

  next();
};

// CSP violation report endpoint
export const cspReportHandler = (req: any, res: any) => {
  if (req.body) {
    console.warn('CSP violation reported:', req.body);
  }
  res.status(204).end();
};

// Security headers validation
export const validateSecurityHeaders = (): void => {
  if (env.NODE_ENV === 'production' && !env.API_URL?.startsWith('https://')) {
    console.warn('API_URL should use HTTPS in production for proper security headers');
  }

  if (helmetOptions.contentSecurityPolicy && !env.CLIENT_URL) {
    console.warn('CLIENT_URL is not set, CSP may be too restrictive');
  }
};

// Export default Helmet configuration
export default helmetOptions;