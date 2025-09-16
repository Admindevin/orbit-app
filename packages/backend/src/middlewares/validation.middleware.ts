import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';

export const validateRequest = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      allowUnknown: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        type: detail.type
      }));

      res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors,
        code: 'VALIDATION_ERROR'
      });
      return;
    }

    req.body = value;
    next();
  };
};

export const validateQuery = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.query, {
      abortEarly: false,
      allowUnknown: false,
      convert: true,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        type: detail.type
      }));

      res.status(400).json({
        success: false,
        error: 'Query validation failed',
        details: errors,
        code: 'QUERY_VALIDATION_ERROR'
      });
      return;
    }

    req.query = value;
    next();
  };
};

export const validateParams = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.params, {
      abortEarly: false,
      allowUnknown: false,
      convert: true,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        type: detail.type
      }));

      res.status(400).json({
        success: false,
        error: 'Parameters validation failed',
        details: errors,
        code: 'PARAMS_VALIDATION_ERROR'
      });
      return;
    }

    req.params = value;
    next();
  };
};

export const validateHeaders = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.headers, {
      abortEarly: false,
      allowUnknown: true,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        type: detail.type
      }));

      res.status(400).json({
        success: false,
        error: 'Headers validation failed',
        details: errors,
        code: 'HEADERS_VALIDATION_ERROR'
      });
      return;
    }

    req.headers = { ...req.headers, ...value };
    next();
  };
};

export const validateFileUpload = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (!req.files || Object.keys(req.files).length === 0) {
    res.status(400).json({
      success: false,
      error: 'No files were uploaded',
      code: 'NO_FILES_UPLOADED'
    });
    return;
  }

  const files = Array.isArray(req.files) 
    ? req.files 
    : Object.values(req.files).flat();

  for (const file of files) {
    if (file.size > 10 * 1024 * 1024) {
      res.status(400).json({
        success: false,
        error: `File ${file.name} is too large. Maximum size is 10MB`,
        code: 'FILE_TOO_LARGE'
      });
      return;
    }

    const allowedMimeTypes = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'video/mp4',
      'video/quicktime',
      'application/pdf'
    ];

    if (!allowedMimeTypes.includes(file.mimetype)) {
      res.status(400).json({
        success: false,
        error: `File type ${file.mimetype} is not allowed`,
        code: 'INVALID_FILE_TYPE'
      });
      return;
    }
  }

  next();
};

export const validatePagination = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));

  req.query.page = page.toString();
  req.query.limit = limit.toString();
  req.query.skip = ((page - 1) * limit).toString();

  next();
};

export const validateSort = (allowedFields: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const sortBy = req.query.sortBy as string || 'createdAt';
    const sortOrder = req.query.sortOrder as string || 'desc';

    if (!allowedFields.includes(sortBy)) {
      res.status(400).json({
        success: false,
        error: `Cannot sort by field: ${sortBy}`,
        code: 'INVALID_SORT_FIELD',
        allowedFields
      });
      return;
    }

    if (sortOrder !== 'asc' && sortOrder !== 'desc') {
      res.status(400).json({
        success: false,
        error: 'Sort order must be either "asc" or "desc"',
        code: 'INVALID_SORT_ORDER'
      });
      return;
    }

    req.query.sortBy = sortBy;
    req.query.sortOrder = sortOrder;

    next();
  };
};