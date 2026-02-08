import { z } from 'zod';

export const PackageSchema = z.object({
  weight: z.number().positive(),
  weightUnit: z.enum(['LBS', 'KGS']),
  length: z.number().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
  dimensionUnit: z.enum(['IN', 'CM']).optional(),
});

export type Package = z.infer<typeof PackageSchema>;