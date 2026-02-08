// Main exports
export { ShippingService } from './services/shipping.service';

// Carrier exports
export { ICarrier } from './carriers/base/carrier.interface';
export { UPSCarrier } from './carriers/ups/ups-carrier';

// Model exports
export { Address, AddressSchema } from './models/address';
export { Package, PackageSchema } from './models/package';
export { RateRequest, RateRequestSchema } from './models/rate-request';
export { RateQuote, RateQuoteSchema } from './models/rate-quote';

// Error exports
export {
  BaseError,
  AuthError,
  CarrierError,
  HttpError,
  ValidationError,
} from './errors';

// Config exports
export { env, validateEnv } from './config/env';