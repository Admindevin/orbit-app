export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  code?: number;
  timestamp: Date;
  pagination?: PaginationMeta;
  metadata?: Record<string, any>;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
  hasNext: boolean;
  hasPrev: boolean;
  nextPage?: number;
  prevPage?: number;
}

export interface ApiError extends Error {
  code?: number;
  details?: any;
  timestamp?: Date;
}

export class ResponseUtil {
  static success<T>(data: T, message: string = 'Success', code: number = 200, metadata?: Record<string, any>): ApiResponse<T> {
    return {
      success: true,
      data,
      message,
      code,
      timestamp: new Date(),
      metadata
    };
  }

  static paginatedSuccess<T>(
    data: T[], 
    pagination: PaginationMeta, 
    message: string = 'Success', 
    code: number = 200,
    metadata?: Record<string, any>
  ): ApiResponse<T[]> {
    return {
      success: true,
      data,
      message,
      code,
      timestamp: new Date(),
      pagination,
      metadata
    };
  }

  static error(message: string = 'Error', code: number = 500, error?: string, details?: any): ApiResponse {
    return {
      success: false,
      message,
      error: error || message,
      code,
      timestamp: new Date(),
      metadata: details ? { details } : undefined
    };
  }

  static notFound(message: string = 'Resource not found', details?: any): ApiResponse {
    return this.error(message, 404, 'Not Found', details);
  }

  static unauthorized(message: string = 'Unauthorized', details?: any): ApiResponse {
    return this.error(message, 401, 'Unauthorized', details);
  }

  static forbidden(message: string = 'Forbidden', details?: any): ApiResponse {
    return this.error(message, 403, 'Forbidden', details);
  }

  static badRequest(message: string = 'Bad request', details?: any): ApiResponse {
    return this.error(message, 400, 'Bad Request', details);
  }

  static validationError(errors: any[], message: string = 'Validation failed'): ApiResponse {
    return {
      success: false,
      message,
      error: 'Validation Error',
      code: 422,
      timestamp: new Date(),
      metadata: { errors }
    };
  }

  static tooManyRequests(message: string = 'Too many requests', retryAfter?: number): ApiResponse {
    const response: ApiResponse = {
      success: false,
      message,
      error: 'Too Many Requests',
      code: 429,
      timestamp: new Date()
    };

    if (retryAfter) {
      response.metadata = { retryAfter };
    }

    return response;
  }

  static fromError(error: any): ApiResponse {
    if (error.response?.data) {
      return {
        success: false,
        ...error.response.data,
        timestamp: new Date(),
      };
    }

    if (error instanceof ApiError) {
      return this.error(
        error.message,
        error.code || 500,
        error.name,
        error.details
      );
    }

    return this.error(error.message || 'Unknown error occurred');
  }

  static createApiError(message: string, code: number = 500, details?: any): ApiError {
    const error = new Error(message) as ApiError;
    error.name = 'ApiError';
    error.code = code;
    error.details = details;
    error.timestamp = new Date();
    return error;
  }

  static isApiResponse(response: any): response is ApiResponse {
    return response && typeof response === 'object' && 'success' in response && 'timestamp' in response;
  }

  static isApiError(error: any): error is ApiError {
    return error instanceof Error && 'code' in error && 'timestamp' in error;
  }

  // Helper to extract error message from various error formats
  static getErrorMessage(error: any, fallback: string = 'An unexpected error occurred'): string {
    if (typeof error === 'string') return error;
    if (error?.message) return error.message;
    if (error?.error) return error.error;
    if (error?.response?.data?.message) return error.response.data.message;
    if (error?.response?.data?.error) return error.response.data.error;
    
    return fallback;
  }

  // Helper to extract error details
  static getErrorDetails(error: any): any {
    if (error?.details) return error.details;
    if (error?.response?.data?.metadata?.details) return error.response.data.metadata.details;
    if (error?.response?.data) return error.response.data;
    
    return null;
  }
}

export default ResponseUtil;