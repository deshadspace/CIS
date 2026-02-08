import { ICarrier } from '../carriers/base/carrier.interface';
import { RateRequest, RateRequestSchema } from '../models/rate-request';
import { RateQuote } from '../models/rate-quote';
import { validate } from '../utils/validation';
import { ValidationError } from '../errors';

/**
 * Main shipping service that orchestrates carrier operations
 */
export class ShippingService {
  private carriers: Map<string, ICarrier> = new Map();

  /**
   * Register a carrier with the service
   */
  registerCarrier(carrier: ICarrier): void {
    this.carriers.set(carrier.getCarrierId(), carrier);
  }

  /**
   * Get rates from a specific carrier
   */
  async getRates(
    carrierId: string,
    request: RateRequest
  ): Promise<RateQuote[]> {
    // Validate request
    const validatedRequest = validate(RateRequestSchema, request);

    // Get carrier
    const carrier = this.carriers.get(carrierId);
    if (!carrier) {
      throw new ValidationError(`Carrier ${carrierId} not found`, {
        availableCarriers: Array.from(this.carriers.keys()),
      });
    }

    // Get rates
    return carrier.getRates(validatedRequest);
  }

  /**
   * Get rates from all registered carriers
   */
  async getRatesFromAllCarriers(request: RateRequest): Promise<RateQuote[]> {
    // Validate request
    const validatedRequest = validate(RateRequestSchema, request);

    // Get rates from all carriers
    const ratePromises = Array.from(this.carriers.values()).map((carrier) =>
      carrier
        .getRates(validatedRequest)
        .catch((error) => {
          console.error(
            `Error getting rates from ${carrier.getCarrierId()}:`,
            error
          );
          return [];
        })
    );

    const results = await Promise.all(ratePromises);
    return results.flat();
  }

  /**
   * Get list of registered carriers
   */
  getRegisteredCarriers(): string[] {
    return Array.from(this.carriers.keys());
  }
}