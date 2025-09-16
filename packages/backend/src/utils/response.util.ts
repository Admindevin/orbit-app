import { Response } from 'express';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
  message?: string;
  pagination?: PaginationInfo;
  metadata?: Record<string, any>;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  pages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export class ResponseUtil {
  /**
   * Send success response
   */
  static success<T>(
    res: Response,
    data: T,
    message: string = 'Success',
    statusCode: number = 200,
    metadata?: Record<string, any>
  ): Response {
    const response: ApiResponse<T> = {
      success: true,
      data,
      message,
      metadata
    };

    return res.status(statusCode).json(response);
  }

  /**
   * Send error response
   */
  static error(
    res: Response,
    error: string,
    code: string = 'INTERNAL_ERROR',
    statusCode: number = 500,
    details?: any
  ): Response {
    const response: ApiResponse = {
      success: false,
      error,
      code
    };

    if (details) {
      response.metadata = { details };
    }

    return res.status(statusCode).json(response);
  }

  /**
   * Send paginated response
   */
  static paginated<T>(
    res: Response,
    data: T[],
    pagination: PaginationInfo,
    message: string = 'Success'
  ): Response {
    const response: ApiResponse<T[]> = {
      success: true,
      data,
      message,
      pagination
    };

    return res.status(200).json(response);
  }

  /**
   * Send created response
   */
  static created<T>(
    res: Response,
    data: T,
    message: string = 'Resource created successfully'
  ): Response {
    return this.success(res, data, message, 201);
  }

  /**
   * Send no content response
   */
  static noContent(res: Response): Response {
    return res.status(204).send();
  }

  /**
   * Send bad request response
   */
  static badRequest(
    res: Response,
    error: string = 'Bad request',
    code: string = 'BAD_REQUEST',
    details?: any
  ): Response {
    return this.error(res, error, code, 400, details);
  }

  /**
   * Send unauthorized response
   */
  static unauthorized(
    res: Response,
    error: string = 'Unauthorized',
    code: string = 'UNAUTHORIZED'
  ): Response {
    return this.error(res, error, code, 401);
  }

  /**
   * Send forbidden response
   */
  static forbidden(
    res: Response,
    error: string = 'Forbidden',
    code: string = 'FORBIDDEN'
  ): Response {
    return this.error(res, error, code, 403);
  }

  /**
   * Send not found response
   */
  static notFound(
    res: Response,
    error: string = 'Resource not found',
    code: string = 'NOT_FOUND'
  ): Response {
    return this.error(res, error, code, 404);
  }

  /**
   * Send conflict response
   */
  static conflict(
    res: Response,
    error: string = 'Resource already exists',
    code: string = 'CONFLICT'
  ): Response {
    return this.error(res, error, code, 409);
  }

  /**
   * Send validation error response
   */
  static validationError(
    res: Response,
    error: string = 'Validation failed',
    details: any
  ): Response {
    return this.error(res, error, 'VALIDATION_ERROR', 400, details);
  }

  /**
   * Send rate limit response
   */
  static rateLimit(
    res: Response,
    error: string = 'Too many requests',
    retryAfter?: number
  ): Response {
    const response: ApiResponse = {
      success: false,
      error,
      code: 'RATE_LIMIT_EXCEEDED'
    };

    if (retryAfter) {
      response.metadata = { retryAfter };
    }

    return res.status(429).json(response);
  }

  /**
   * Send service unavailable response
   */
  static serviceUnavailable(
    res: Response,
    error: string = 'Service temporarily unavailable',
    code: string = 'SERVICE_UNAVAILABLE'
  ): Response {
    return this.error(res, error, code, 503);
  }

  /**
   * Create pagination info from query and total count
   */
  static createPaginationInfo(
    page: number,
    limit: number,
    total: number
  ): PaginationInfo {
    const pages = Math.ceil(total / limit);
    
    return {
      page,
      limit,
      total,
      pages,
      hasNext: page < pages,
      hasPrev: page > 1
    };
  }

  /**
   * Set response headers
   */
  static setHeaders(res: Response, headers: Record<string, string>): void {
    Object.entries(headers).forEach(([key, value]) => {
      res.setHeader(key, value);
    });
  }

  /**
   * Set cache control headers
   */
  static setCacheControl(res: Response, maxAge: number = 300): void {
    res.setHeader('Cache-Control', `public, max-age=${maxAge}`);
  }

  /**
   * Set no cache headers
   */
  static setNoCache(res: Response): void {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }

  /**
   * Download file response
   */
  static download(
    res: Response,
    fileBuffer: Buffer,
    filename: string,
    contentType: string = 'application/octet-stream'
  ): Response {
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', fileBuffer.length.toString());

    return res.send(fileBuffer);
  }

  /**
   * Redirect response
   */
  static redirect(res: Response, url: string, statusCode: number = 302): void {
    res.redirect(statusCode, url);
  }
}

// Default export for convenience
export default ResponseUtil;