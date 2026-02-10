import { z } from 'zod';

/**
 * Zod schemas for runtime validation of UPS API responses
 * These ensure we never process malformed data from the UPS API
 */

// OAuth Token Response Schema
export const UPSTokenResponseSchema = z.object({
  access_token: z.string().min(1, 'Access token cannot be empty'),
  token_type: z.string(),
  expires_in: z.number().positive('Expires in must be positive'),
  status: z.string().optional(),
});

export type UPSTokenResponse = z.output<typeof UPSTokenResponseSchema>;

// Rated Package Schema
const UPSRatedPackageSchema = z.object({
  TransportationCharges: z.object({
    CurrencyCode: z.string(),
    MonetaryValue: z.string(),
  }).optional(),
  ServiceOptionsCharges: z.object({
    CurrencyCode: z.string(),
    MonetaryValue: z.string(),
  }).optional(),
  TotalCharges: z.object({
    CurrencyCode: z.string(),
    MonetaryValue: z.string(),
  }),
  Weight: z.string().optional(),
  BillingWeight: z.object({
    UnitOfMeasurement: z.object({
      Code: z.string(),
    }),
    Weight: z.string(),
  }).optional(),
});

// Rated Shipment Schema
const UPSRatedShipmentSchema = z.object({
  Service: z.object({
    Code: z.string(),
    Description: z.string().optional(),
  }),
  RatedShipmentAlert: z.array(z.object({
    Code: z.string(),
    Description: z.string(),
  })).optional(),
  BillingWeight: z.object({
    UnitOfMeasurement: z.object({
      Code: z.string(),
    }),
    Weight: z.string(),
  }).optional(),
  TransportationCharges: z.object({
    CurrencyCode: z.string(),
    MonetaryValue: z.string(),
  }).optional(),
  ServiceOptionsCharges: z.object({
    CurrencyCode: z.string(),
    MonetaryValue: z.string(),
  }).optional(),
  TotalCharges: z.object({
    CurrencyCode: z.string().length(3, 'Currency code must be 3 characters'),
    MonetaryValue: z.string().refine(
      (val) => !isNaN(parseFloat(val)) && parseFloat(val) >= 0,
      'MonetaryValue must be a valid non-negative number'
    ),
  }),
  GuaranteedDelivery: z.object({
    BusinessDaysInTransit: z.string(),
    DeliveryByTime: z.string().optional(),
  }).optional(),
  RatedPackage: z.array(UPSRatedPackageSchema).optional(),
  TimeInTransit: z.object({
    ServiceSummary: z.object({
      Service: z.object({
        Description: z.string(),
      }),
      EstimatedArrival: z.object({
        Arrival: z.object({
          Date: z.string(),
          Time: z.string(),
        }),
        BusinessDaysInTransit: z.string(),
      }),
    }),
  }).optional(),
});

// Rate Response Schema
export const UPSRateResponseSchema = z.object({
  RateResponse: z.object({
    Response: z.object({
      ResponseStatus: z.object({
        Code: z.string(),
        Description: z.string(),
      }),
      Alert: z.array(z.object({
        Code: z.string(),
        Description: z.string(),
      })).optional(),
    }),
    RatedShipment: z.array(UPSRatedShipmentSchema).min(1, 'At least one rated shipment required'),
  }),
});

export type UPSRateResponse = z.output<typeof UPSRateResponseSchema>;

// Error Response Schema
export const UPSErrorResponseSchema = z.object({
  response: z.object({
    errors: z.array(z.object({
      code: z.string(),
      message: z.string(),
    })),
  }),
});

export type UPSErrorResponse = z.output<typeof UPSErrorResponseSchema>;