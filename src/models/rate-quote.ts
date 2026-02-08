import { z } from 'zod';

/**
 * Normalized rate quote returned to caller
 */
export const RateQuoteSchema = z.object({
  carrier: z.string(),
  service: z.string(),
  serviceCode: z.string(),
  totalCharge: z.number(),
  currency: z.string(),
  deliveryDate: z.string().optional(),
  deliveryDays: z.number().optional(),
  guaranteed: z.boolean().optional(),
});

export type RateQuote = z.infer<typeof RateQuoteSchema>;