import { BaseError } from './base.error';
import { ZodError } from 'zod';

/**
 * Error for validation failures
 */
export class ValidationError extends BaseError {
  constructor(message: string, details?: Record<string, any>) {
    super(message, 'VALIDATION_ERROR', details, 400);
  }

  static fromZodError(error: ZodError): ValidationError {
    return new ValidationError('Validation failed', {
      errors: error.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      })),
    });
  }
}