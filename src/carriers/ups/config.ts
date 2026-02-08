import { CarrierConfig } from '../base/types';
import { env } from '../../config/env';

/**
 * UPS carrier configuration
 */
export const upsConfig: CarrierConfig = {
  baseUrl: env.ups.baseUrl,
  authUrl: env.ups.authUrl,
  clientId: env.ups.clientId,
  clientSecret: env.ups.clientSecret,
  timeout: env.ups.timeout,
};