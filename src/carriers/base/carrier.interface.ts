import { RateRequest } from '../../models/rate-request';
import { RateQuote } from '../../models/rate-quote';

/**
 * Base interface that all shipping carriers must implement
 */
export interface ICarrier {
  /**
   * Get shipping rates for a shipment
   */
  getRates(request: RateRequest): Promise<RateQuote[]>;
  
  /**
   * Get carrier identifier
   */
  getCarrierId(): string;
}