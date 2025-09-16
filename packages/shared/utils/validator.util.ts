import validator from 'validator';
import { CryptoUtil } from './crypto.util';

export class ValidatorUtil {
  // Email validation with disposable email check
  static isEmail(email: string, options: { allowDisposable?: boolean } = {}): boolean {
    if (!validator.isEmail(email)) return false;
    
    if (!options.allowDisposable) {
      // Simple check for common disposable email domains
      const disposableDomains = [
        'tempmail', 'temp', 'fake', 'throwaway', 'trash', 'guerrillamail',
        'mailinator', '10minutemail', 'disposable', 'yopmail'
      ];
      
      const domain = email.split('@')[1];
      if (disposableDomains.some(d => domain.includes(d))) {
        return false;
      }
    }
    
    return true;
  }

  // URL validation with additional options
  static isURL(url: string, options: validator.IsURLOptions = {}): boolean {
    const defaultOptions: validator.IsURLOptions = {
      protocols: ['http', 'https'],
      require_protocol: true,
      require_valid_protocol: true,
      require_host: true,
      require_tld: true,
    };
    
    return validator.isURL(url, { ...defaultOptions, ...options });
  }

  // Phone number validation (international format)
  static isPhoneNumber(phone: string, countryCode?: string): boolean {
    if (countryCode) {
      return validator.isMobilePhone(phone, countryCode as any, { strictMode: true });
    }
    return validator.isMobilePhone(phone, 'any', { strictMode: true });
  }

  // Strong password validation with configurable options
  static isStrongPassword(
    password: string, 
    options: {
      minLength?: number;
      minLowercase?: number;
      minUppercase?: number;
      minNumbers?: number;
      minSymbols?: number;
    } = {}
  ): boolean {
    const defaultOptions = {
      minLength: 8,
      minLowercase: 1,
      minUppercase: 1,
      minNumbers: 1,
      minSymbols: 1,
    };
    
    return validator.isStrongPassword(password, { ...defaultOptions, ...options });
  }

  // Date validation with range
  static isDate(date: string, options: { format?: string; min?: Date; max?: Date } = {}): boolean {
    const format = options.format || 'YYYY-MM-DD';
    
    if (!validator.isDate(date, { format, strictMode: true })) {
      return false;
    }
    
    const dateObj = new Date(date);
    
    if (options.min && dateObj < options.min) {
      return false;
    }
    
    if (options.max && dateObj > options.max) {
      return false;
    }
    
    return true;
  }

  // Credit card validation with type detection
  static isCreditCard(cardNumber: string): { isValid: boolean; type?: string } {
    const isValid = validator.isCreditCard(cardNumber);
    
    if (!isValid) {
      return { isValid: false };
    }
    
    // Simple card type detection
    if (cardNumber.startsWith('4')) {
      return { isValid: true, type: 'visa' };
    } else if (cardNumber.startsWith('5')) {
      return { isValid: true, type: 'mastercard' };
    } else if (cardNumber.startsWith('34') || cardNumber.startsWith('37')) {
      return { isValid: true, type: 'amex' };
    } else if (cardNumber.startsWith('6')) {
      return { isValid: true, type: 'discover' };
    }
    
    return { isValid: true, type: 'unknown' };
  }

  // UUID validation
  static isUUID(uuid: string, version: 3 | 4 | 5 | '3' | '4' | '5' | 'all' = 4): boolean {
    return validator.isUUID(uuid, version);
  }

  // JSON validation
  static isJSON(json: string): boolean {
    return validator.isJSON(json);
  }

  // IP address validation
  static isIP(ip: string, version: 4 | 6 = 4): boolean {
    return validator.isIP(ip, version);
  }

  // Domain validation
  static isDomain(domain: string): boolean {
    return validator.isFQDN(domain, {
      require_tld: true,
      allow_underscores: false,
      allow_trailing_dot: false,
    });
  }

  // Alpha-numeric validation
  static isAlphanumeric(input: string, locale: validator.AlphanumericLocale = 'en-US'): boolean {
    return validator.isAlphanumeric(input, locale);
  }

  // Empty check
  static isEmpty(input: string): boolean {
    return validator.isEmpty(input, { ignore_whitespace: true });
  }

  // Length check
  static isLength(input: string, options: { min?: number; max?: number }): boolean {
    return validator.isLength(input, options);
  }

  // Custom validation with regex
  static matches(input: string, pattern: RegExp | string): boolean {
    return validator.matches(input, pattern);
  }

  // Check if string contains only numbers
  static isNumeric(input: string): boolean {
    return validator.isNumeric(input);
  }

  // Check if string is a valid hexadecimal color
  static isHexColor(input: string): boolean {
    return validator.isHexColor(input);
  }

  // Check if string is a valid MongoDB ID
  static isMongoId(input: string): boolean {
    return validator.isMongoId(input);
  }

  // Check if string is a valid JWT token
  static isJWT(input: string): boolean {
    return validator.isJWT(input);
  }

  // Check if string is a valid latitude
  static isLatLong(input: string): boolean {
    return validator.isLatLong(input);
  }

  // Check if string is a valid postal code
  static isPostalCode(input: string, locale: 'any' | validator.PostalCodeLocale = 'any'): boolean {
    return validator.isPostalCode(input, locale);
  }

  // Check if string is a valid semantic version
  static isSemVer(input: string): boolean {
    return validator.isSemVer(input);
  }

  // Sanitization methods
  static escape(input: string): string {
    return validator.escape(input);
  }

  static normalizeEmail(email: string, options: validator.NormalizeEmailOptions = {}): string {
    const defaultOptions: validator.NormalizeEmailOptions = {
      all_lowercase: true,
      gmail_remove_dots: false,
      gmail_remove_subaddress: false,
      outlookdotcom_remove_subaddress: false,
      yahoo_remove_subaddress: false,
      icloud_remove_subaddress: false,
    };
    
    return validator.normalizeEmail(email, { ...defaultOptions, ...options }) || email;
  }

  static trim(input: string, chars?: string): string {
    return chars ? validator.trim(input, chars) : validator.trim(input);
  }

  static toBoolean(input: string): boolean {
    return validator.toBoolean(input);
  }

  static toDate(input: string): Date {
    return new Date(input);
  }

  static toFloat(input: string): number {
    return validator.toFloat(input);
  }

  static toInt(input: string, radix: number = 10): number {
    return validator.toInt(input, radix);
  }

  static stripLow(input: string, keep_new_lines: boolean = false): string {
    return validator.stripLow(input, keep_new_lines);
  }

  static blacklist(input: string, chars: string): string {
    return validator.blacklist(input, chars);
  }

  static whitelist(input: string, chars: string): string {
    return validator.whitelist(input, chars);
  }

  // Advanced validation with custom rules
  static validatePasswordStrength(password: string): {
    isValid: boolean;
    score: number; // 0-4
    feedback: string[];
  } {
    const feedback: string[] = [];
    let score = 0;

    // Length check
    if (password.length >= 8) {
      score++;
    } else {
      feedback.push('Password should be at least 8 characters long');
    }

    // Lowercase check
    if (/[a-z]/.test(password)) {
      score++;
    } else {
      feedback.push('Password should contain at least one lowercase letter');
    }

    // Uppercase check
    if (/[A-Z]/.test(password)) {
      score++;
    } else {
      feedback.push('Password should contain at least one uppercase letter');
    }

    // Number check
    if (/\d/.test(password)) {
      score++;
    } else {
      feedback.push('Password should contain at least one number');
    }

    // Special character check
    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      score++;
    } else {
      feedback.push('Password should contain at least one special character');
    }

    return {
      isValid: score >= 4,
      score,
      feedback: score >= 4 ? ['Password is strong'] : feedback
    };
  }

  // Validate object against schema
  static validateObject<T>(obj: T, schema: Record<keyof T, (value: any) => boolean>): {
    isValid: boolean;
    errors: Record<keyof T, string[]>;
  } {
    const errors: Record<string, string[]> = {};

    for (const [key, validatorFn] of Object.entries(schema)) {
      const value = (obj as any)[key];
      if (!validatorFn(value)) {
        if (!errors[key]) {
          errors[key] = [];
        }
        errors[key].push(`Validation failed for ${key}`);
      }
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors: errors as Record<keyof T, string[]>
    };
  }

  // Batch validation with detailed results
  static validateAll(rules: Array<{
    value: any;
    validator: (value: any) => boolean;
    message: string;
    field?: string;
  }>): { isValid: boolean; errors: Array<{ field?: string; message: string }> } {
    const errors: Array<{ field?: string; message: string }> = [];

    rules.forEach(({ value, validator: validate, message, field }) => {
      if (!validate(value)) {
        errors.push({ field, message });
      }
    });

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Validate file
  static validateFile(file: File, options: {
    maxSize?: number; // in bytes
    allowedTypes?: string[];
    allowedExtensions?: string[];
  } = {}): { isValid: boolean; error?: string } {
    const { maxSize = 10 * 1024 * 1024, allowedTypes = [], allowedExtensions = [] } = options;

    if (file.size > maxSize) {
      return { isValid: false, error: `File size exceeds ${maxSize / 1024 / 1024}MB limit` };
    }

    if (allowedTypes.length > 0 && !allowedTypes.includes(file.type)) {
      return { isValid: false, error: `File type ${file.type} is not allowed` };
    }

    if (allowedExtensions.length > 0) {
      const extension = file.name.split('.').pop()?.toLowerCase();
      if (!extension || !allowedExtensions.includes(extension)) {
        return { isValid: false, error: `File extension .${extension} is not allowed` };
      }
    }

    return { isValid: true };
  }

  // Validate array
  static validateArray<T>(
    array: T[],
    validatorFn: (item: T) => boolean,
    options: { minLength?: number; maxLength?: number } = {}
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    const { minLength = 0, maxLength = Infinity } = options;

    if (array.length < minLength) {
      errors.push(`Array must contain at least ${minLength} items`);
    }

    if (array.length > maxLength) {
      errors.push(`Array must contain at most ${maxLength} items`);
    }

    array.forEach((item, index) => {
      if (!validatorFn(item)) {
        errors.push(`Item at index ${index} is invalid`);
      }
    });

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

export default ValidatorUtil;