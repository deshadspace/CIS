import { ZodSchema } from 'zod';
import { ValidationError } from '../errors';

/**
 * Validate data against a Zod schema
 */
export function validate<T>(schema: ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data);
  
  if (!result.success) {
    throw ValidationError.fromZodError(result.error);
  }
  
  return result.data;
}