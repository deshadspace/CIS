import { z } from 'zod';

export const AddressSchema = z.object({
  street: z.string().optional(),
  city: z.string(),
  state: z.string().optional(),
  postalCode: z.string(),
  country: z.string().length(2),
  isResidential: z.boolean().optional(),
});

export type Address = z.infer<typeof AddressSchema>;