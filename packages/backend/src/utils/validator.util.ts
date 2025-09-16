import Joi from 'joi';
import { Types } from 'mongoose';

export class ValidatorUtil {
  /**
   * Common validation schemas
   */
  static readonly schemas = {
    objectId: Joi.string().custom((value, helpers) => {
      if (!Types.ObjectId.isValid(value)) {
        return helpers.error('any.invalid');
      }
      return value;
    }, 'ObjectId validation'),

    email: Joi.string().email().lowercase().trim(),

    password: Joi.string()
      .min(8)
      .max(100)
      .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .message(
        'Password must contain at least one lowercase letter, one uppercase letter, and one number'
      ),

    phone: Joi.string().pattern(/^\+?[1-9]\d{1,14}$/),

    url: Joi.string().uri(),

    username: Joi.string()
      .min(3)
      .max(30)
      .pattern(/^[a-zA-Z0-9_]+$/)
      .message('Username can only contain letters, numbers, and underscores'),

    uuid: Joi.string().uuid({ version: 'uuidv4' }),

    date: Joi.date().iso(),

    timestamp: Joi.date().timestamp('javascript'),

    json: Joi.string().custom((value, helpers) => {
      try {
        JSON.parse(value);
        return value;
      } catch {
        return helpers.error('any.invalid');
      }
    }, 'JSON validation')
  };

  /**
   * Validate data against schema
   */
  static validate<T>(
    data: any,
    schema: Joi.Schema,
    options: Joi.ValidationOptions = {}
  ): { value: T; error?: Joi.ValidationError } {
    const defaultOptions: Joi.ValidationOptions = {
      abortEarly: false,
      allowUnknown: false,
      stripUnknown: true,
      ...options
    };

    const result = schema.validate(data, defaultOptions);
    
    return {
      value: result.value as T,
      error: result.error
    };
  }

  /**
   * Validate and throw if invalid
   */
  static validateOrThrow<T>(
    data: any,
    schema: Joi.Schema,
    options?: Joi.ValidationOptions
  ): T {
    const result = this.validate<T>(data, schema, options);
    
    if (result.error) {
      throw result.error;
    }
    
    return result.value;
  }

  /**
   * Create pagination validation schema
   */
  static paginationSchema(defaultLimit: number = 20): Joi.ObjectSchema {
    return Joi.object({
      page: Joi.number().integer().min(1).default(1),
      limit: Joi.number().integer().min(1).max(100).default(defaultLimit),
      sortBy: Joi.string(),
      sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
      search: Joi.string().trim().max(100)
    });
  }

  /**
   * Create filter validation schema
   */
  static filterSchema(fields: string[]): Joi.ObjectSchema {
    const filterFields: Record<string, Joi.Schema> = {};
    
    fields.forEach(field => {
      filterFields[field] = Joi.alternatives().try(
        Joi.string(),
        Joi.number(),
        Joi.boolean(),
        Joi.array().items(Joi.string(), Joi.number(), Joi.boolean())
      );
    });

    return Joi.object(filterFields);
  }

  /**
   * Sanitize HTML to prevent XSS
   */
  static sanitizeHtml(html: string): string {
    // Basic HTML sanitization - in production, use a library like dompurify
    return html
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/on\w+="[^"]*"/g, '')
      .replace(/on\w+='[^']*'/g, '')
      .replace(/javascript:/gi, '');
  }

  /**
   * Validate file upload
   */
  static validateFile(
    file: Express.Multer.File,
    options: {
      maxSize?: number;
      allowedMimeTypes?: string[];
      allowedExtensions?: string[];
    } = {}
  ): { isValid: boolean; error?: string } {
    const {
      maxSize = 10 * 1024 * 1024, // 10MB
      allowedMimeTypes = [
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp',
        'video/mp4',
        'video/quicktime',
        'application/pdf'
      ],
      allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.mp4', '.mov', '.pdf']
    } = options;

    // Check file size
    if (file.size > maxSize) {
      return {
        isValid: false,
        error: `File size must be less than ${maxSize / 1024 / 1024}MB`
      };
    }

    // Check MIME type
    if (allowedMimeTypes.length > 0 && !allowedMimeTypes.includes(file.mimetype)) {
      return {
        isValid: false,
        error: `File type ${file.mimetype} is not allowed`
      };
    }

    // Check file extension
    const extension = file.originalname.toLowerCase().substring(
      file.originalname.lastIndexOf('.')
    );
    
    if (allowedExtensions.length > 0 && !allowedExtensions.includes(extension)) {
      return {
        isValid: false,
        error: `File extension ${extension} is not allowed`
      };
    }

    return { isValid: true };
  }

  /**
   * Validate email format
   */
  static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Validate URL format
   */
  static isValidUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Validate phone number format
   */
  static isValidPhone(phone: string): boolean {
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    return phoneRegex.test(phone.replace(/\s/g, ''));
  }

  /**
   * Validate strong password
   */
  static isStrongPassword(password: string): boolean {
    return (
      password.length >= 8 &&
      /[a-z]/.test(password) &&
      /[A-Z]/.test(password) &&
      /\d/.test(password)
    );
  }

  /**
   * Normalize email address
   */
  static normalizeEmail(email: string): string {
    return email.toLowerCase().trim();
  }

  /**
   * Normalize string (trim and remove extra spaces)
   */
  static normalizeString(str: string): string {
    return str.trim().replace(/\s+/g, ' ');
  }

  /**
   * Escape regex special characters
   */
  static escapeRegex(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * Validate MongoDB ObjectId
   */
  static isValidObjectId(id: string): boolean {
    return Types.ObjectId.isValid(id);
  }

  /**
   * Validate UUID v4
   */
  static isValidUUID(uuid: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }

  /**
   * Validate date format
   */
  static isValidDate(date: string): boolean {
    return !isNaN(Date.parse(date));
  }

  /**
   * Validate JSON string
   */
  static isValidJSON(str: string): boolean {
    try {
      JSON.parse(str);
      return true;
    } catch {
      return false;
    }
  }
}

// Default export for convenience
export default ValidatorUtil;