import { ZodSchema, ZodError } from 'zod';
import { CarrierError } from '../errors';

/**
 * Generic API response validator
 * Validates unknown data against a Zod schema and provides helpful errors
 */
export class ApiValidator {
  /**
   * Validate and parse API response data
   * Throws CarrierError with validation details if parsing fails
   */
  static validate<T>(schema: ZodSchema<T>, data: unknown, context?: string): T {
    try {
      return schema.parse(data);
    } catch (error) {
      if (error instanceof ZodError) {
        const errorMessages = error.errors.map(
          (err) => `${err.path.join('.')}: ${err.message}`
        );

        throw new CarrierError(
          `Invalid API response${context ? ` from ${context}` : ''}: ${errorMessages.join(', ')}`,
          {
            validationErrors: error.errors,
            receivedData: data,
          }
        );
      }
      throw error;
    }
  }

  /**
   * Safely validate API response, returning null on failure
   * Use when validation failure should be handled gracefully
   */
  static safeParse<T>(schema: ZodSchema<T>, data: unknown): T | null {
    const result = schema.safeParse(data);
    return result.success ? result.data : null;
  }

  /**
   * Validate array of items
   * Provides better error messages for array validation failures
   */
  static validateArray<T>(
    itemSchema: ZodSchema<T>,
    data: unknown,
    context?: string
  ): T[] {
    if (!Array.isArray(data)) {
      throw new CarrierError(
        `Expected array${context ? ` for ${context}` : ''}, received ${typeof data}`,
        { receivedData: data }
      );
    }

    return data.map((item, index) => {
      try {
        return itemSchema.parse(item);
      } catch (error) {
        if (error instanceof ZodError) {
          throw new CarrierError(
            `Invalid item at index ${index}${context ? ` in ${context}` : ''}: ${error.errors[0].message}`,
            {
              index,
              validationErrors: error.errors,
              receivedData: item,
            }
          );
        }
        throw error;
      }
    });
  }
}