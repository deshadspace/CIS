/**
 * Structured error for consistent error handling
 */
export interface StructuredError {
  code: string;
  message: string;
  details?: Record<string, any>;
  originalError?: Error;
}