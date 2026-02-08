import { ICarrier } from '../base/carrier.interface';
import { RateRequest } from '../../models/rate-request';
import { RateQuote } from '../../models/rate-quote';
import { UPSAuth } from './ups-auth';
import { UPSMapper } from './ups-mapper';
import { upsConfig } from './config';
import { HttpClient } from '../../utils/http-client';
import { CarrierError } from '../../errors';
import { UPSRateResponse, UPSErrorResponse } from './ups-api-types';

/**
 * UPS carrier implementation
 */
export class UPSCarrier implements ICarrier {
  private auth: UPSAuth;
  private httpClient: HttpClient;

  constructor() {
    this.auth = new UPSAuth(upsConfig);
    this.httpClient = new HttpClient(upsConfig.baseUrl, upsConfig.timeout);
  }

  /**
   * Get carrier identifier
   */
  getCarrierId(): string {
    return 'UPS';
  }

  /**
   * Get shipping rates from UPS
   */
  async getRates(request: RateRequest): Promise<RateQuote[]> {
    try {
      // Get authentication token
      const token = await this.auth.getAccessToken();

      // Convert internal request to UPS format
      const upsRequest = UPSMapper.toUPSRateRequest(request);

      // Determine request option based on service level
      const requestOption = request.serviceLevel ? 'Rate' : 'Shop';

      // Make API request
      const response = await this.httpClient.post<UPSRateResponse>(
        `/rating/v2409/${requestOption}`,
        upsRequest,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      // Convert UPS response to internal format
      return UPSMapper.toRateQuotes(response);
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  /**
   * Handle and transform errors
   */
  private handleError(error: any): Error {
    // If it's already one of our errors, pass through
    if (error.code && error.code !== 'HTTP_ERROR') {
      return error;
    }

    // Handle HTTP errors with UPS error response
    if (error.statusCode) {
      const details = error.details?.response as UPSErrorResponse | undefined;

      if (details?.response?.errors) {
        const upsErrors = details.response.errors;
        return new CarrierError(
          `UPS API Error: ${upsErrors.map((e) => e.message).join(', ')}`,
          {
            errors: upsErrors,
            statusCode: error.statusCode,
          },
          error.statusCode
        );
      }

      // Handle rate limiting
      if (error.statusCode === 429) {
        return new CarrierError(
          'Rate limit exceeded',
          { statusCode: 429 },
          429
        );
      }

      // Handle authentication errors
      if (error.statusCode === 401 || error.statusCode === 403) {
        this.auth.clearToken(); // Clear cached token
        return new CarrierError(
          'Authentication failed',
          { statusCode: error.statusCode },
          error.statusCode
        );
      }

      return new CarrierError(
        `HTTP ${error.statusCode} error`,
        { statusCode: error.statusCode },
        error.statusCode
      );
    }

    return new CarrierError('Unknown carrier error', {
      originalError: error.message,
    });
  }
}