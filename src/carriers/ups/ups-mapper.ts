import { RateRequest } from '../../models/rate-request';
import { RateQuote } from '../../models/rate-quote';
import { Address } from '../../models/address';
import { Package } from '../../models/package';
import {
  UPSRateRequest,
  UPSRateResponse,
  UPSAddress,
  UPSPackage,
  UPSRatedShipment,
} from './ups-api-types';

/**
 * Maps between internal domain models and UPS API formats
 */
export class UPSMapper {
  /**
   * Convert internal RateRequest to UPS API format
   */
  static toUPSRateRequest(request: RateRequest): UPSRateRequest {
    const packages = request.packages.map(this.toUPSPackage);

    return {
      RateRequest: {
        Request: {
          TransactionReference: {
            CustomerContext: 'Rating Request',
          },
        },
        Shipment: {
          Shipper: {
            Address: this.toUPSAddress(request.origin),
          },
          ShipTo: {
            Address: this.toUPSAddress(request.destination),
          },
          ShipFrom: {
            Address: this.toUPSAddress(request.origin),
          },
          ...(request.serviceLevel && {
            Service: {
              Code: this.mapServiceLevel(request.serviceLevel),
            },
          }),
          Package: packages.length === 1 ? packages[0] : packages,
        },
      },
    };
  }

  /**
   * Convert UPS API response to internal RateQuote array
   */
  static toRateQuotes(response: UPSRateResponse): RateQuote[] {
    const ratedShipments = response.RateResponse.RatedShipment;

    return ratedShipments.map((shipment) => this.toRateQuote(shipment));
  }

  /**
   * Convert single UPS rated shipment to RateQuote
   */
  private static toRateQuote(shipment: UPSRatedShipment): RateQuote {
    const totalCharge = parseFloat(shipment.TotalCharges.MonetaryValue);
    const currency = shipment.TotalCharges.CurrencyCode;

    const quote: RateQuote = {
      carrier: 'UPS',
      service: shipment.Service.Description || shipment.Service.Code,
      serviceCode: shipment.Service.Code,
      totalCharge,
      currency,
    };

    // Add delivery information if available
    if (shipment.GuaranteedDelivery) {
      quote.deliveryDays = parseInt(
        shipment.GuaranteedDelivery.BusinessDaysInTransit
      );
      quote.guaranteed = true;
    } else if (shipment.TimeInTransit?.ServiceSummary) {
      const arrival = shipment.TimeInTransit.ServiceSummary.EstimatedArrival;
      quote.deliveryDate = arrival.Arrival.Date;
      quote.deliveryDays = parseInt(arrival.BusinessDaysInTransit);
    }

    return quote;
  }

  /**
   * Convert internal Address to UPS Address format
   */
  private static toUPSAddress(address: Address): UPSAddress {
    const upsAddress: UPSAddress = {
      City: address.city,
      PostalCode: address.postalCode,
      CountryCode: address.country,
    };

    if (address.street) {
      upsAddress.AddressLine = [address.street];
    }

    if (address.state) {
      upsAddress.StateProvinceCode = address.state;
    }

    if (address.isResidential) {
      upsAddress.ResidentialAddressIndicator = '01';
    }

    return upsAddress;
  }

  /**
   * Convert internal Package to UPS Package format
   */
  private static toUPSPackage(pkg: Package): UPSPackage {
    const upsPackage: UPSPackage = {
      PackagingType: {
        Code: '02', // Customer Supplied Package
        Description: 'Package',
      },
      PackageWeight: {
        UnitOfMeasurement: {
          Code: pkg.weightUnit,
        },
        Weight: pkg.weight.toString(),
      },
    };

    if (pkg.length && pkg.width && pkg.height) {
      upsPackage.Dimensions = {
        UnitOfMeasurement: {
          Code: pkg.dimensionUnit || 'IN',
        },
        Length: pkg.length.toString(),
        Width: pkg.width.toString(),
        Height: pkg.height.toString(),
      };
    }

    return upsPackage;
  }

  /**
   * Map internal service level to UPS service code
   */
  private static mapServiceLevel(serviceLevel: string): string {
    const serviceCodes: Record<string, string> = {
      GROUND: '03',
      TWO_DAY: '02',
      NEXT_DAY: '01',
      NEXT_DAY_AIR: '01',
      SECOND_DAY_AIR: '02',
      UPS_GROUND: '03',
      THREE_DAY: '12',
    };

    return serviceCodes[serviceLevel.toUpperCase()] || serviceLevel;
  }
}