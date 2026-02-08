/**
 * OAuth token response
 */
export interface OAuthToken {
  access_token: string;
  token_type: string;
  expires_in: number;
  issued_at: number;
}

/**
 * Interface for carrier authentication
 */
export interface IAuth {
  /**
   * Get valid access token (from cache or by refreshing)
   */
  getAccessToken(): Promise<string>;
  
  /**
   * Clear cached token (force refresh on next request)
   */
  clearToken(): void;
}