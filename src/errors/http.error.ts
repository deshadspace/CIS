import { BaseError } from './base.error';

/**
 * Error for HTTP failures
 */
export class HttpError extends BaseError {
  constructor(
    message: string,
    statusCode: number,
    details?: Record<string, any>
  ) {
    super(message, 'HTTP_ERROR', details, statusCode);
  }
}