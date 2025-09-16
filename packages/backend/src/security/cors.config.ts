import { CorsOptions } from 'cors';
import { getEnvironment } from '../config/env';

const env = getEnvironment();

// Allowed origins
const allowedOrigins = [
  env.CLIENT_URL || 'http://localhost:3000',
  env.ADMIN_URL || 'http://localhost:3001',
  'https://*.orbit-app.com',
  'https://orbit-app.com',
  'https://*.vercel.app',
  'https://*.netlify.app'
];

// Development origins
const developmentOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
  'http://127.0.0.1:5173'
];

// Mobile app origins
const mobileOrigins = [
  'capacitor://localhost',
  'ionic://localhost'
];

// Combine all allowed origins
const allAllowedOrigins = [
  ...allowedOrigins,
  ...(env.NODE_ENV === 'development' ? developmentOrigins : []),
  ...mobileOrigins
];

// CORS options configuration
export const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps, curl requests)
    if (!origin) {
      return callback(null, true);
    }

    // Check if origin is allowed
    if (allAllowedOrigins.some(allowedOrigin => {
      if (allowedOrigin.includes('*')) {
        // Handle wildcard subdomains
        const regex = new RegExp(`^${allowedOrigin.replace('*.', '[^.]+\\.')}$`);
        return regex.test(origin);
      }
      return origin === allowedOrigin;
    })) {
      return callback(null, true);
    }

    // Origin not allowed
    console.warn(`CORS blocked: ${origin} is not in allowed origins`);
    callback(new Error('Not allowed by CORS'));
  },

  credentials: true,

  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'],

  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'Authorization',
    'X-API-Key',
    'X-Request-ID',
    'X-CSRF-Token',
    'X-Client-Version',
    'X-Device-ID',
    'X-Platform',
    'X-Time-Zone',
    'Accept-Language',
    'Cache-Control',
    'If-Modified-Since',
    'If-None-Match'
  ],

  exposedHeaders: [
    'Content-Length',
    'Content-Type',
    'Date',
    'ETag',
    'Last-Modified',
    'X-Request-ID',
    'X-RateLimit-Limit',
    'X-RateLimit-Remaining',
    'X-RateLimit-Reset',
    'X-Total-Count',
    'X-Page',
    'X-Per-Page',
    'X-Total-Pages'
  ],

  maxAge: 600, // 10 minutes

  optionsSuccessStatus: 200,

  preflightContinue: false
};

// Strict CORS options for sensitive endpoints
export const strictCorsOptions: CorsOptions = {
  ...corsOptions,
  origin: env.CLIENT_URL || 'http://localhost:3000', // Only allow main client
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-API-Key',
    'X-CSRF-Token'
  ]
};

// Public API CORS options (more permissive)
export const publicApiCorsOptions: CorsOptions = {
  origin: '*', // Allow all origins
  methods: ['GET', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Accept',
    'X-API-Key'
  ],
  exposedHeaders: [
    'Content-Type',
    'Content-Length',
    'X-Total-Count'
  ],
  maxAge: 300, // 5 minutes
  optionsSuccessStatus: 200
};

// Webhook CORS options
export const webhookCorsOptions: CorsOptions = {
  origin: (origin, callback) => {
    // Allow specific webhook providers
    const webhookOrigins = [
      'https://api.stripe.com',
      'https://hooks.stripe.com',
      'https://api.github.com',
      'https://api.slack.com',
      'https://events.pagerduty.com',
      'https://webhook.gcp.com'
    ];

    if (!origin || webhookOrigins.includes(origin)) {
      return callback(null, true);
    }

    callback(new Error('Webhook origin not allowed'));
  },
  methods: ['POST'],
  allowedHeaders: [
    'Content-Type',
    'User-Agent',
    'X-Forwarded-For',
    'X-Signature',
    'X-Webhook-Secret'
  ],
  optionsSuccessStatus: 200
};

// Mobile app CORS options
export const mobileCorsOptions: CorsOptions = {
  origin: mobileOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Device-ID',
    'X-Platform',
    'X-Client-Version',
    'X-Time-Zone'
  ]
};

// Admin panel CORS options
export const adminCorsOptions: CorsOptions = {
  origin: env.ADMIN_URL || 'http://localhost:3001',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-API-Key',
    'X-CSRF-Token',
    'X-Admin-Token'
  ]
};

// CORS middleware with dynamic options
export const dynamicCors = (req: any, res: any, next: any) => {
  const path = req.path;
  
  let options: CorsOptions = corsOptions;

  // Apply different CORS rules based on route
  if (path.startsWith('/api/v1/admin')) {
    options = adminCorsOptions;
  } else if (path.startsWith('/api/v1/webhooks')) {
    options = webhookCorsOptions;
  } else if (path.startsWith('/api/v1/public')) {
    options = publicApiCorsOptions;
  } else if (path.startsWith('/api/v1/mobile')) {
    options = mobileCorsOptions;
  } else if (path.startsWith('/api/v1/auth')) {
    options = strictCorsOptions;
  }

  // Set CORS headers manually for OPTIONS preflight
  if (req.method === 'OPTIONS') {
    if (options.origin) {
      if (typeof options.origin === 'function') {
        options.origin(req, (err: any, origin: any) => {
          if (!err && origin) {
            res.setHeader('Access-Control-Allow-Origin', origin);
          }
        });
      } else if (typeof options.origin === 'string') {
        res.setHeader('Access-Control-Allow-Origin', options.origin);
      } else if (Array.isArray(options.origin)) {
        const requestOrigin = req.headers.origin;
        if (requestOrigin && options.origin.includes(requestOrigin)) {
          res.setHeader('Access-Control-Allow-Origin', requestOrigin);
        }
      }
    }

    if (options.credentials) {
      res.setHeader('Access-Control-Allow-Credentials', 'true');
    }

    if (options.methods) {
      res.setHeader('Access-Control-Allow-Methods', options.methods.join(','));
    }

    if (options.allowedHeaders) {
      res.setHeader('Access-Control-Allow-Headers', options.allowedHeaders.join(','));
    }

    if (options.maxAge) {
      res.setHeader('Access-Control-Max-Age', options.maxAge.toString());
    }

    res.status(options.optionsSuccessStatus || 204).end();
    return;
  }

  // Set CORS headers for actual requests
  if (options.origin) {
    if (typeof options.origin === 'function') {
      options.origin(req, (err: any, origin: any) => {
        if (!err && origin) {
          res.setHeader('Access-Control-Allow-Origin', origin);
        }
      });
    } else if (typeof options.origin === 'string') {
      res.setHeader('Access-Control-Allow-Origin', options.origin);
    } else if (Array.isArray(options.origin)) {
      const requestOrigin = req.headers.origin;
      if (requestOrigin && options.origin.includes(requestOrigin)) {
        res.setHeader('Access-Control-Allow-Origin', requestOrigin);
      }
    }
  }

  if (options.credentials) {
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  }

  if (options.exposedHeaders) {
    res.setHeader('Access-Control-Expose-Headers', options.exposedHeaders.join(','));
  }

  next();
};

// CORS error handler
export const corsErrorHandler = (err: any, req: any, res: any, next: any) => {
  if (err) {
    return res.status(403).json({
      success: false,
      error: 'CORS policy violation',
      code: 'CORS_ERROR'
    });
  }
  next();
};

// Validate CORS configuration
export const validateCorsConfig = (): void => {
  if (!env.CLIENT_URL && env.NODE_ENV === 'production') {
    console.warn('CLIENT_URL environment variable is not set in production');
  }

  if (corsOptions.origin === '*') {
    console.warn('CORS is configured to allow all origins. This is not recommended for production.');
  }
};

// Export default CORS options
export default corsOptions;