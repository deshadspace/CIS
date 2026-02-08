import { BaseError } from './base.error';

/**
 * Error for authentication failures
 */
export class AuthError extends BaseError {
  constructor(message: string, details?: Record<string, any>) {
    super(message, 'AUTH_ERROR', details, 401);
  }
}