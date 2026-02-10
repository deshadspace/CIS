import { ICarrier } from '../base/carrier.interface';
import { RateRequest } from '../../models/rate-request';
import { RateQuote } from '../../models/rate-quote';
import { UPSAuth } from './ups-auth';
import { UPSMapper } from './ups-mapper';
import { upsConfig } from './config';
import { HttpClient } from '../../utils/http-client';
import { CarrierError } from '../../errors';
import { UPSRateResponseSchema, UPSErrorResponseSchema } from './ups-response-schemas';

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

      // Make API request - returns unknown, we'll validate it
      const rawResponse = await this.httpClient.post(
        `/rating/v2409/${requestOption}`,
        upsRequest,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      // Validate response structure before using it
      const validatedResponse = UPSRateResponseSchema.parse(rawResponse);

      // Convert validated UPS response to internal format
      return UPSMapper.toRateQuotes(validatedResponse);
    } catch (error: unknown) {
      throw this.handleError(error);
    }
  }

  /**
   * Handle and transform errors
   */
  private handleError(error: unknown): Error {
    // If it's already one of our errors, pass through
    if (error instanceof Error && 'code' in error && error.code !== 'HTTP_ERROR') {
      return error;
    }

    // Handle Zod validation errors
    if (error instanceof Error && error.name === 'ZodError') {
      return new CarrierError('Invalid response from UPS API', {
        validationError: error.message,
      });
    }

    // Handle HTTP errors with UPS error response
    if (error instanceof Error && 'statusCode' in error) {
      const httpError = error as Error & { statusCode?: number; details?: { response?: unknown } };
      
      if (httpError.statusCode) {
        // Try to parse error response
        if (httpError.details?.response) {
          try {
            const parsedError = UPSErrorResponseSchema.safeParse(httpError.details.response);
            if (parsedError.success) {
              const upsErrors = parsedError.data.response.errors;
              return new CarrierError(
                `UPS API Error: ${upsErrors.map((e) => e.message).join(', ')}`,
                {
                  errors: upsErrors,
                  statusCode: httpError.statusCode,
                },
                httpError.statusCode
              );
            }
          } catch {
            // If parsing fails, fall through to generic error handling
          }
        }

        // Handle rate limiting
        if (httpError.statusCode === 429) {
          return new CarrierError(
            'Rate limit exceeded',
            { statusCode: 429 },
            429
          );
        }

        // Handle authentication errors
        if (httpError.statusCode === 401 || httpError.statusCode === 403) {
          this.auth.clearToken(); // Clear cached token
          return new CarrierError(
            'Authentication failed',
            { statusCode: httpError.statusCode },
            httpError.statusCode
          );
        }

        return new CarrierError(
          `HTTP ${httpError.statusCode} error`,
          { statusCode: httpError.statusCode },
          httpError.statusCode
        );
      }
    }

    return new CarrierError('Unknown carrier error', {
      originalError: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}