import { IAuth, OAuthToken } from '../base/auth.interface';
import { CarrierConfig } from '../base/types';
import { AuthError } from '../../errors';
import { UPSTokenResponseSchema } from './ups-response-schemas';
import axios from 'axios';

/**
 * UPS OAuth 2.0 authentication implementation
 */
export class UPSAuth implements IAuth {
  private token: OAuthToken | null = null;
  private config: CarrierConfig;

  constructor(config: CarrierConfig) {
    this.config = config;
  }

  /**
   * Get valid access token (cached or fresh)
   */
  async getAccessToken(): Promise<string> {
    if (this.token && this.isTokenValid()) {
      return this.token.access_token;
    }

    await this.fetchToken();
    return this.token!.access_token;
  }

  /**
   * Clear cached token
   */
  clearToken(): void {
    this.token = null;
  }

  /**
   * Check if current token is still valid
   */
  private isTokenValid(): boolean {
    if (!this.token) return false;

    const now = Date.now();
    const expiresAt = this.token.issued_at + this.token.expires_in * 1000;
    // Add 60 second buffer before expiry
    return now < expiresAt - 60000;
  }

  /**
   * Fetch new token from UPS OAuth endpoint
   */
  private async fetchToken(): Promise<void> {
    try {
      const credentials = Buffer.from(
        `${this.config.clientId}:${this.config.clientSecret}`
      ).toString('base64');

      const response = await axios.post(
        this.config.authUrl,
        'grant_type=client_credentials',
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Authorization: `Basic ${credentials}`,
          },
          timeout: this.config.timeout || 30000,
        }
      );

      // Validate the token response structure
      const validatedToken = UPSTokenResponseSchema.parse(response.data);

      this.token = {
        access_token: validatedToken.access_token,
        token_type: validatedToken.token_type,
        expires_in: validatedToken.expires_in,
        issued_at: Date.now(),
      };
    } catch (error: unknown) {
      this.token = null;

      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const message = error.response?.data?.error_description || error.message;

        throw new AuthError(`Authentication failed: ${message}`, {
          statusCode: status,
          response: error.response?.data,
        });
      }

      // Handle Zod validation errors
      if (error instanceof Error && error.name === 'ZodError') {
        throw new AuthError('Invalid token response from UPS', {
          validationError: error.message,
        });
      }

      throw new AuthError('Authentication failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }
}