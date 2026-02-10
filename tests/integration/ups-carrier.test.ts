import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UPSCarrier } from '../../src/carriers/ups/ups-carrier';
import { RateRequest } from '../../src/models/rate-request';
import { CarrierError, AuthError } from '../../src/errors';
import rateResponseFixture from '../fixtures/ups-rate-response.json';
import errorFixtures from '../fixtures/ups-error-responses.json';

// Mock axios module
vi.mock('axios', () => {
  const mockPost = vi.fn();
  const mockGet = vi.fn();
  const mockDelete = vi.fn();
  const mockIsAxiosError = vi.fn((error: unknown) => {
    return typeof error === 'object' && error !== null && 'isAxiosError' in error;
  });
  
  const mockAxiosInstance = {
    post: mockPost,
    get: mockGet,
    delete: mockDelete,
  };
  
  const mockCreate = vi.fn(() => mockAxiosInstance);
  
  return {
    default: {
      create: mockCreate,
      post: mockPost,
      get: mockGet,
      delete: mockDelete,
      isAxiosError: mockIsAxiosError,
    },
  };
});

import axios from 'axios';

describe('UPSCarrier Integration Tests', () => {
  let carrier: UPSCarrier;
  let sampleRequest: RateRequest;

  beforeEach(() => {
    vi.clearAllMocks();
    carrier = new UPSCarrier();

    sampleRequest = {
      origin: {
        street: '123 Main St',
        city: 'San Francisco',
        state: 'CA',
        postalCode: '94105',
        country: 'US',
        isResidential: false,
      },
      destination: {
        street: '456 Broadway',
        city: 'New York',
        state: 'NY',
        postalCode: '10001',
        country: 'US',
        isResidential: true,
      },
      packages: [
        {
          weight: 5,
          weightUnit: 'LBS',
          dimensionUnit: 'IN',
          length: 10,
          width: 8,
          height: 6,
        },
      ],
    };
  });

  describe('Authentication', () => {
    it('should acquire OAuth token successfully', async () => {
      const mockPost = axios.post as ReturnType<typeof vi.fn>;
      
      mockPost
        .mockResolvedValueOnce({
          data: errorFixtures.tokenResponse,
        })
        .mockResolvedValueOnce({
          data: rateResponseFixture,
        });

      const quotes = await carrier.getRates(sampleRequest);

      expect(quotes).toHaveLength(3);
      expect(axios.post).toHaveBeenCalledTimes(2);
    });

    it('should reuse cached token for subsequent requests', async () => {
      const mockPost = axios.post as ReturnType<typeof vi.fn>;
      
      mockPost
        .mockResolvedValueOnce({
          data: errorFixtures.tokenResponse,
        })
        .mockResolvedValue({
          data: rateResponseFixture,
        });

      await carrier.getRates(sampleRequest);
      await carrier.getRates(sampleRequest);

      expect(axios.post).toHaveBeenCalledTimes(3);
    });

    it('should handle authentication failure', async () => {
      const mockPost = axios.post as ReturnType<typeof vi.fn>;
      
      mockPost.mockRejectedValueOnce({
        isAxiosError: true,
        response: {
          status: 401,
          data: { error_description: 'Invalid credentials' },
        },
      });

      await expect(carrier.getRates(sampleRequest)).rejects.toThrow(AuthError);
    });
  });

  describe('Rate Request Building', () => {
    it('should build correct UPS request payload', async () => {
      const mockPost = axios.post as ReturnType<typeof vi.fn>;
      
      mockPost
        .mockResolvedValueOnce({
          data: errorFixtures.tokenResponse,
        })
        .mockResolvedValueOnce({
          data: rateResponseFixture,
        });

      await carrier.getRates(sampleRequest);

      const calls = mockPost.mock.calls;
      const rateCall = calls[1];
      const payload = rateCall[1];

      expect(payload.RateRequest).toBeDefined();
      expect(payload.RateRequest.Shipment.Shipper.Address.City).toBe('San Francisco');
      expect(payload.RateRequest.Shipment.ShipTo.Address.City).toBe('New York');
    });

    it('should use Shop option when no service level specified', async () => {
      const mockPost = axios.post as ReturnType<typeof vi.fn>;
      
      mockPost
        .mockResolvedValueOnce({
          data: errorFixtures.tokenResponse,
        })
        .mockResolvedValueOnce({
          data: rateResponseFixture,
        });

      await carrier.getRates(sampleRequest);

      const calls = mockPost.mock.calls;
      const rateCall = calls[1];
      expect(rateCall[0]).toContain('/Shop');
    });
  });

  describe('Response Parsing', () => {
    it('should parse successful rate response correctly', async () => {
      const mockPost = axios.post as ReturnType<typeof vi.fn>;
      
      mockPost
        .mockResolvedValueOnce({
          data: errorFixtures.tokenResponse,
        })
        .mockResolvedValueOnce({
          data: rateResponseFixture,
        });

      const quotes = await carrier.getRates(sampleRequest);

      expect(quotes).toHaveLength(3);
      expect(quotes[0]).toMatchObject({
        carrier: 'UPS',
        service: 'UPS Ground',
        serviceCode: '03',
        totalCharge: 23.45,
        currency: 'USD',
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle 400 Bad Request errors', async () => {
      const mockPost = axios.post as ReturnType<typeof vi.fn>;
      
      mockPost
        .mockResolvedValueOnce({
          data: errorFixtures.tokenResponse,
        })
        .mockRejectedValueOnce({
          isAxiosError: true,
          response: {
            status: 400,
            data: errorFixtures.badRequest,
          },
        });

      await expect(carrier.getRates(sampleRequest)).rejects.toThrow(CarrierError);
    });

    it('should handle 429 Rate Limit errors', async () => {
      const mockPost = axios.post as ReturnType<typeof vi.fn>;
      
      mockPost
        .mockResolvedValueOnce({
          data: errorFixtures.tokenResponse,
        })
        .mockRejectedValueOnce({
          isAxiosError: true,
          response: {
            status: 429,
            data: errorFixtures.rateLimitExceeded,
          },
        });

      try {
        await carrier.getRates(sampleRequest);
        expect.fail('Should have thrown error');
      } catch (error) {
        expect(error).toBeInstanceOf(CarrierError);
        expect((error as CarrierError).message).toContain('Rate limit');
      }
    });

    it('should handle network timeout', async () => {
      const mockPost = axios.post as ReturnType<typeof vi.fn>;
      
      mockPost
        .mockResolvedValueOnce({
          data: errorFixtures.tokenResponse,
        })
        .mockRejectedValueOnce({
          isAxiosError: true,
          code: 'ECONNABORTED',
          message: 'timeout of 30000ms exceeded',
        });

      await expect(carrier.getRates(sampleRequest)).rejects.toThrow();
    });
  });

  describe('Carrier Info', () => {
    it('should return correct carrier ID', () => {
      expect(carrier.getCarrierId()).toBe('UPS');
    });
  });
});