import dotenv from 'dotenv';

dotenv.config();

/**
 * Environment configuration
 */
export const env = {
  ups: {
    baseUrl: process.env.UPS_BASE_URL || 'https://wwwcie.ups.com/api',
    authUrl: process.env.UPS_AUTH_URL || 'https://wwwcie.ups.com/security/v1/oauth/token',
    clientId: process.env.UPS_CLIENT_ID || '',
    clientSecret: process.env.UPS_CLIENT_SECRET || '',
    timeout: parseInt(process.env.UPS_TIMEOUT || '30000', 10),
  },
  nodeEnv: process.env.NODE_ENV || 'development',
};

/**
 * Validate required environment variables
 */
export function validateEnv(): void {
  const required = ['UPS_CLIENT_ID', 'UPS_CLIENT_SECRET'];
  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0 && env.nodeEnv !== 'test') {
    console.warn(
      `Warning: Missing environment variables: ${missing.join(', ')}`
    );
  }
}