import axios, { AxiosInstance, AxiosRequestConfig, AxiosError } from 'axios';
import { HttpError } from '../errors';

/**
 * HTTP client wrapper with error handling
 * Returns unknown to force validation at call sites
 */
export class HttpClient {
  private client: AxiosInstance;

  constructor(baseURL: string, timeout: number = 30000) {
    this.client = axios.create({
      baseURL,
      timeout,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * GET request - returns unknown to force validation
   */
  async get(url: string, config?: AxiosRequestConfig): Promise<unknown> {
    try {
      const response = await this.client.get(url, config);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * POST request - returns unknown to force validation
   */
  async post(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig
  ): Promise<unknown> {
    try {
      const response = await this.client.post(url, data, config);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * DELETE request - returns unknown to force validation
   */
  async delete(url: string, config?: AxiosRequestConfig): Promise<unknown> {
    try {
      const response = await this.client.delete(url, config);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  private handleError(error: unknown): Error {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;

      if (axiosError.code === 'ECONNABORTED') {
        return new HttpError('Request timeout', 408);
      }

      if (!axiosError.response) {
        return new HttpError('Network error', 0, {
          message: axiosError.message,
        });
      }

      const statusCode = axiosError.response.status;
      const data = axiosError.response.data;

      return new HttpError(
        `HTTP ${statusCode} error`,
        statusCode,
        { response: data }
      );
    }

    return error instanceof Error ? error : new Error('Unknown error');
  }
}