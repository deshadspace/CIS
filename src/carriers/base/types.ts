/**
 * Common types used across carrier implementations
 */

export enum ServiceLevel {
  GROUND = 'GROUND',
  TWO_DAY = 'TWO_DAY',
  NEXT_DAY = 'NEXT_DAY',
  INTERNATIONAL = 'INTERNATIONAL',
}

export interface CarrierConfig {
  baseUrl: string;
  authUrl: string;
  clientId: string;
  clientSecret: string;
  timeout?: number;
}