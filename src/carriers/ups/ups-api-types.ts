/**
 * UPS API request and response types
 * Based on UPS Rating API documentation
 */

// OAuth Token Response
export interface UPSTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  status: string;
}

// Rating Request Types
export interface UPSRateRequest {
  RateRequest: {
    Request?: {
      TransactionReference?: {
        CustomerContext?: string;
      };
    };
    Shipment: {
      Shipper: {
        Name?: string;
        ShipperNumber?: string;
        Address: UPSAddress;
      };
      ShipTo: {
        Name?: string;
        Address: UPSAddress;
      };
      ShipFrom?: {
        Name?: string;
        Address: UPSAddress;
      };
      Service?: {
        Code: string;
        Description?: string;
      };
      Package: UPSPackage | UPSPackage[];
    };
  };
}

export interface UPSAddress {
  AddressLine?: string[];
  City: string;
  StateProvinceCode?: string;
  PostalCode: string;
  CountryCode: string;
  ResidentialAddressIndicator?: string;
}

export interface UPSPackage {
  PackagingType: {
    Code: string;
    Description?: string;
  };
  Dimensions?: {
    UnitOfMeasurement: {
      Code: string;
    };
    Length: string;
    Width: string;
    Height: string;
  };
  PackageWeight: {
    UnitOfMeasurement: {
      Code: string;
    };
    Weight: string;
  };
}

// Rating Response Types
export interface UPSRateResponse {
  RateResponse: {
    Response: {
      ResponseStatus: {
        Code: string;
        Description: string;
      };
      Alert?: Array<{
        Code: string;
        Description: string;
      }>;
    };
    RatedShipment: UPSRatedShipment[];
  };
}

export interface UPSRatedShipment {
  Service: {
    Code: string;
    Description?: string;
  };
  RatedShipmentAlert?: Array<{
    Code: string;
    Description: string;
  }>;
  BillingWeight?: {
    UnitOfMeasurement: {
      Code: string;
    };
    Weight: string;
  };
  TransportationCharges?: {
    CurrencyCode: string;
    MonetaryValue: string;
  };
  ServiceOptionsCharges?: {
    CurrencyCode: string;
    MonetaryValue: string;
  };
  TotalCharges: {
    CurrencyCode: string;
    MonetaryValue: string;
  };
  GuaranteedDelivery?: {
    BusinessDaysInTransit: string;
    DeliveryByTime?: string;
  };
  RatedPackage?: UPSRatedPackage[];
  TimeInTransit?: {
    ServiceSummary: {
      Service: {
        Description: string;
      };
      EstimatedArrival: {
        Arrival: {
          Date: string;
          Time: string;
        };
        BusinessDaysInTransit: string;
      };
    };
  };
}

export interface UPSRatedPackage {
  TransportationCharges?: {
    CurrencyCode: string;
    MonetaryValue: string;
  };
  ServiceOptionsCharges?: {
    CurrencyCode: string;
    MonetaryValue: string;
  };
  TotalCharges: {
    CurrencyCode: string;
    MonetaryValue: string;
  };
  Weight?: string;
  BillingWeight?: {
    UnitOfMeasurement: {
      Code: string;
    };
    Weight: string;
  };
}

// Error Response
export interface UPSErrorResponse {
  response: {
    errors: Array<{
      code: string;
      message: string;
    }>;
  };
}