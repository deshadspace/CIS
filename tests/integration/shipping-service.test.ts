import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ShippingService } from '../../src/services/shipping.service';
import { UPSCarrier } from '../../src/carriers/ups/ups-carrier';
import { RateRequest } from '../../src/models/rate-request';
import { ValidationError } from '../../src/errors';
import rateResponseFixture from '../fixtures/ups-rate-response.json';
import errorFixtures from '../fixtures/ups-error-responses.json';

// Mock axios
vi.mock('axios', () => {
  const mockAxios: any = {
    create: vi.fn(() => mockAxios),
    post: vi.fn(),
    get: vi.fn(),
    delete: vi.fn(),
    isAxiosError: vi.fn((error: any) => error?.isAxiosError === true),
  };
  return { default: mockAxios };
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
          // Missing required fields
        },
      };

      await expect(
        service.getRates('UPS', invalidRequest as any)
      ).rejects.toThrow(ValidationError);
    });

    it('should accept valid request', async () => {
      (axios.post as any)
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
          postalCode: '', // Empty postal code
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
          country: 'USA', // Should be 2 letters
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
            weight: -5, // Negative weight
            weightUnit: 'LBS' as const,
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
        packages: [], // No packages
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
      (axios.post as any)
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
      } catch (error: any) {
        expect(error.details?.availableCarriers).toContain('UPS');
      }
    });
  });

  describe('Multi-Carrier Requests', () => {
    it('should get rates from all carriers', async () => {
      (axios.post as any)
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
      (axios.post as any)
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
      (axios.post as any)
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
      (axios.post as any)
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