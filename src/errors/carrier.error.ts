import { BaseError } from './base.error';

/**
 * Error for carrier API failures
 */
export class CarrierError extends BaseError {
  constructor(message: string, details?: Record<string, any>, statusCode?: number) {
    super(message, 'CARRIER_ERROR', details, statusCode);
  }
}