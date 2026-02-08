import { z } from 'zod';
import { AddressSchema } from './address';
import { PackageSchema } from './package';

/**
 * Rate request schema
 */
export const RateRequestSchema = z.object({
  origin: AddressSchema,
  destination: AddressSchema,
  packages: z.array(PackageSchema).min(1, 'At least one package required'),
  serviceLevel: z.string().optional(),
});

// Use z.output to get the type AFTER defaults are applied
export type RateRequest = z.output<typeof RateRequestSchema>;