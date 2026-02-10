import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ShippingService } from '../../src/services/shipping.service';
import { UPSCarrier } from '../../src/carriers/ups/ups-carrier';
import { RateRequest } from '../../src/models/rate-request';
import { ValidationError } from '../../src/errors';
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

describe('ShippingService Integration Tests', () => {
  let service: ShippingService;
  let validRequest: RateRequest;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new ShippingService();

    validRequest = {
      origin: {
        street: '123 Main St',
        city: 'San Francisco',
        state: 'CA',
        postalCode: '94105',
        country: 'US',
      },
      destination: {
        street: '456 Broadway',
        city: 'New York',
        state: 'NY',
        postalCode: '10001',
        country: 'US',
      },
      packages: [
        {
          weight: 5,
          weightUnit: 'LBS' as const,
          dimensionUnit: 'IN' as const,
        },
      ],
    };
  });

  describe('Carrier Registration', () => {
    it('should register a carrier', () => {
      const carrier = new UPSCarrier();
      service.registerCarrier(carrier);

      expect(service.getRegisteredCarriers()).toContain('UPS');
    });

    it('should list all registered carriers', () => {
      const upsCarrier = new UPSCarrier();
      service.registerCarrier(upsCarrier);

      const carriers = service.getRegisteredCarriers();
      expect(carriers).toEqual(['UPS']);
    });
  });

  describe('Rate Request Validation', () => {
    it('should validate request before processing', async () => {
      const carrier = new UPSCarrier();
      service.registerCarrier(carrier);

      const invalidRequest = {
        origin: {
          city: 'San Francisco',
        },
      };

      await expect(
        service.getRates('UPS', invalidRequest as RateRequest)
      ).rejects.toThrow(ValidationError);
    });

    it('should accept valid request', async () => {
      const mockPost = axios.post as ReturnType<typeof vi.fn>;
      
      mockPost
        .mockResolvedValueOnce({
          data: errorFixtures.tokenResponse,
        })
        .mockResolvedValueOnce({
          data: rateResponseFixture,
        });

      const carrier = new UPSCarrier();
      service.registerCarrier(carrier);

      const quotes = await service.getRates('UPS', validRequest);
      expect(quotes).toBeDefined();
      expect(quotes.length).toBeGreaterThan(0);
    });

    it('should validate postal codes', async () => {
      const invalidRequest = {
        ...validRequest,
        origin: {
          ...validRequest.origin,
          postalCode: '',
        },
      };

      const carrier = new UPSCarrier();
      service.registerCarrier(carrier);

      await expect(service.getRates('UPS', invalidRequest)).rejects.toThrow(
        ValidationError
      );
    });

    it('should validate country codes', async () => {
      const invalidRequest = {
        ...validRequest,
        origin: {
          ...validRequest.origin,
          country: 'USA',
        },
      };

      const carrier = new UPSCarrier();
      service.registerCarrier(carrier);

      await expect(service.getRates('UPS', invalidRequest)).rejects.toThrow(
        ValidationError
      );
    });

    it('should validate package weight', async () => {
      const invalidRequest = {
        ...validRequest,
        packages: [
          {
            weight: -5,
            weightUnit: 'LBS' as const,
            dimensionUnit: 'IN' as const,
          },
        ],
      };

      const carrier = new UPSCarrier();
      service.registerCarrier(carrier);

      await expect(service.getRates('UPS', invalidRequest)).rejects.toThrow(
        ValidationError
      );
    });

    it('should require at least one package', async () => {
      const invalidRequest = {
        ...validRequest,
        packages: [],
      };

      const carrier = new UPSCarrier();
      service.registerCarrier(carrier);

      await expect(service.getRates('UPS', invalidRequest)).rejects.toThrow(
        ValidationError
      );
    });
  });

  describe('Single Carrier Requests', () => {
    it('should get rates from specific carrier', async () => {
      const mockPost = axios.post as ReturnType<typeof vi.fn>;
      
      mockPost
        .mockResolvedValueOnce({
          data: errorFixtures.tokenResponse,
        })
        .mockResolvedValueOnce({
          data: rateResponseFixture,
        });

      const carrier = new UPSCarrier();
      service.registerCarrier(carrier);

      const quotes = await service.getRates('UPS', validRequest);

      expect(quotes).toHaveLength(3);
      expect(quotes.every((q) => q.carrier === 'UPS')).toBe(true);
    });

    it('should throw error for unknown carrier', async () => {
      await expect(
        service.getRates('FEDEX', validRequest)
      ).rejects.toThrow(ValidationError);
    });

    it('should provide available carriers in error', async () => {
      const carrier = new UPSCarrier();
      service.registerCarrier(carrier);

      try {
        await service.getRates('FEDEX', validRequest);
        expect.fail('Should have thrown error');
      } catch (error) {
        expect((error as ValidationError).details?.availableCarriers).toContain('UPS');
      }
    });
  });

  describe('Multi-Carrier Requests', () => {
    it('should get rates from all carriers', async () => {
      const mockPost = axios.post as ReturnType<typeof vi.fn>;
      
      mockPost
        .mockResolvedValueOnce({
          data: errorFixtures.tokenResponse,
        })
        .mockResolvedValueOnce({
          data: rateResponseFixture,
        });

      const upsCarrier = new UPSCarrier();
      service.registerCarrier(upsCarrier);

      const quotes = await service.getRatesFromAllCarriers(validRequest);

      expect(quotes.length).toBeGreaterThan(0);
      expect(quotes.every((q) => q.carrier === 'UPS')).toBe(true);
    });

    it('should handle failures from individual carriers gracefully', async () => {
      const mockPost = axios.post as ReturnType<typeof vi.fn>;
      
      mockPost
        .mockResolvedValueOnce({
          data: errorFixtures.tokenResponse,
        })
        .mockRejectedValueOnce(new Error('Carrier failed'));

      const upsCarrier = new UPSCarrier();
      service.registerCarrier(upsCarrier);

      const quotes = await service.getRatesFromAllCarriers(validRequest);
      expect(quotes).toEqual([]);
    });
  });

  describe('Response Normalization', () => {
    it('should return normalized rate quotes', async () => {
      const mockPost = axios.post as ReturnType<typeof vi.fn>;
      
      mockPost
        .mockResolvedValueOnce({
          data: errorFixtures.tokenResponse,
        })
        .mockResolvedValueOnce({
          data: rateResponseFixture,
        });

      const carrier = new UPSCarrier();
      service.registerCarrier(carrier);

      const quotes = await service.getRates('UPS', validRequest);

      quotes.forEach((quote) => {
        expect(quote).toHaveProperty('carrier');
        expect(quote).toHaveProperty('service');
        expect(quote).toHaveProperty('serviceCode');
        expect(quote).toHaveProperty('totalCharge');
        expect(quote).toHaveProperty('currency');
      });
    });

    it('should handle quotes with different prices', async () => {
      const mockPost = axios.post as ReturnType<typeof vi.fn>;
      
      mockPost
        .mockResolvedValueOnce({
          data: errorFixtures.tokenResponse,
        })
        .mockResolvedValueOnce({
          data: rateResponseFixture,
        });

      const carrier = new UPSCarrier();
      service.registerCarrier(carrier);

      const quotes = await service.getRates('UPS', validRequest);

      expect(quotes[0].totalCharge).toBeLessThan(
        quotes[quotes.length - 1].totalCharge
      );
    });
  });
});