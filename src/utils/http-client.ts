import axios, { AxiosInstance, AxiosRequestConfig, AxiosError } from 'axios';
import { HttpError } from '../errors';

/**
 * HTTP client wrapper with error handling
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

  async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    try {
      const response = await this.client.get<T>(url, config);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async post<T>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<T> {
    try {
      const response = await this.client.post<T>(url, data, config);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    try {
      const response = await this.client.delete<T>(url, config);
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