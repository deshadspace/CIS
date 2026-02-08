# Shipping Carrier Integration Service

A production-ready TypeScript service for integrating with shipping carriers, starting with UPS Rating API. Built with extensibility in mind to support multiple carriers (FedEx, USPS, DHL) and operations (rating, labeling, tracking).

## Architecture Overview

### Design Principles

1. **Separation of Concerns**: Clear boundaries between authentication, request mapping, carrier communication, and domain models
2. **Extensibility**: Plugin architecture allows adding new carriers without modifying existing code
3. **Type Safety**: Strong TypeScript types with runtime validation using Zod
4. **Error Handling**: Structured errors with context for debugging and user feedback
5. **Testability**: Dependency injection and interface-based design enable comprehensive testing

### Directory Structure

```
shipping-carrier-integration/
├── src/
│   ├── carriers/
│   │   ├── base/
│   │   │   ├── carrier.interface.ts
│   │   │   ├── auth.interface.ts
│   │   │   └── types.ts
│   │   │
│   │   └── ups/
│   │       ├── ups-carrier.ts
│   │       ├── ups-auth.ts
│   │       ├── ups-api-types.ts
│   │       ├── ups-mapper.ts
│   │       └── config.ts
│   │
│   ├── config/
│   │   └── env.ts
│   │
│   ├── models/
│   │   ├── address.ts
│   │   ├── package.ts
│   │   ├── rate-request.ts
│   │   ├── rate-quote.ts
│   │   └── structured-error.ts
│   │
│   ├── errors/
│   │   ├── base.error.ts
│   │   ├── auth.error.ts
│   │   ├── carrier.error.ts
│   │   ├── http.error.ts
│   │   ├── validation.error.ts
│   │   └── index.ts
│   │
│   ├── services/
│   │   └── shipping.service.ts
│   │
│   ├── utils/
│   │   ├── http-client.ts
│   │   └── validation.ts
│   │
│   └── index.ts
│
├── tests/
│   ├── fixtures/
│   │   ├── ups-rate-request.json
│   │   ├── ups-rate-response.json
│   │   └── ups-error-responses.json
|   |   └── http.stub.ts
│   │
│   ├── integration/
│   │   ├── ups-carrier.test.ts
│   │   └── shipping-service.test.ts
│   │
│   └── setup.ts
│
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
├── vitest.config.json
└── README.md

```

## Key Design Decisions

### 1. Interface-Based Architecture

All carriers implement the `ICarrier` interface:

```typescript
interface ICarrier {
  getRates(request: RateRequest): Promise<RateQuote[]>;
  getCarrierId(): string;
}
```

This enables:
- Easy addition of new carriers (FedEx, USPS, DHL)
- Swapping carriers at runtime
- Testing with mock implementations

### 2. Authentication Abstraction

OAuth 2.0 flow is encapsulated in `IAuth` interface:

```typescript
interface IAuth {
  getAccessToken(): Promise<string>;
  clearToken(): void;
}
```

The `UPSAuth` class:
- Acquires tokens via client credentials flow
- Caches tokens until expiry (with 60s buffer)
- Transparently refreshes expired tokens
- Is completely independent of the carrier logic

### 3. Request/Response Mapping

The `UPSMapper` class separates:
- Internal domain models (carrier-agnostic)
- External API formats (UPS-specific)

Benefits:
- Callers never see UPS-specific structures
- Easy to add mappers for other carriers
- Centralized transformation logic

### 4. Validation Strategy

Two-tier validation:
1. **Schema validation** (Zod): Type-safe compile time + runtime checks
2. **Business validation**: Carrier-specific rules

Example:
```typescript
const AddressSchema = z.object({
  street: z.string().min(1),
  city: z.string().min(1),
  state: z.string().length(2).optional(),
  postalCode: z.string().min(1),
  country: z.string().length(2),
});
```

### 5. Error Handling Hierarchy

```
BaseError
├── ValidationError (400)
├── AuthError (401)
├── CarrierError (4xx/5xx)
└── HttpError (network issues)
```

Each error includes:
- Structured error code
- Human-readable message
- Context details for debugging
- HTTP status code (when applicable)

### 6. HTTP Client Wrapper

Custom `HttpClient` class wraps axios to:
- Standardize error handling
- Add timeout configuration
- Convert axios errors to our error hierarchy
- Support future middleware (logging, retries)

## How to Run

### Installation

```bash
npm install
```

### Configuration

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Edit `.env` with your UPS credentials:

```
UPS_CLIENT_ID=your_client_id
UPS_CLIENT_SECRET=your_client_secret
```

### Build

```bash
npm run build
```

### Run Tests

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage
```

### Usage Example

```typescript
import { ShippingService, UPSCarrier, RateRequest } from './src';

const service = new ShippingService();
service.registerCarrier(new UPSCarrier());

const request: RateRequest = {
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
      weightUnit: 'LBS',
      length: 10,
      width: 8,
      height: 6,
    },
  ],
};

// Get rates from UPS
const quotes = await service.getRates('UPS', request);

// Or get rates from all carriers
const allQuotes = await service.getRatesFromAllCarriers(request);
```

## Testing Strategy

### Integration Tests

Tests are written as **integration tests** that:
1. Stub HTTP responses at the axios layer
2. Use realistic payloads from UPS documentation
3. Verify end-to-end behavior without hitting live APIs

### Test Coverage

- **Authentication lifecycle**: Token acquisition, caching, refresh
- **Request building**: Correct UPS payload construction
- **Response parsing**: Normalization to internal models
- **Error scenarios**: 4xx, 5xx, timeouts, malformed responses
- **Validation**: Input validation before API calls

### Running Tests

```bash
# All tests
npm test

# Watch mode during development
npm run test:watch

# Coverage report
npm run test:coverage
```

## Adding a New Carrier (FedEx Example)

### 1. Create FedEx implementation

```typescript
// src/carriers/fedex/fedex-carrier.ts
export class FedExCarrier implements ICarrier {
  async getRates(request: RateRequest): Promise<RateQuote[]> {
    // FedEx-specific implementation
  }
  
  getCarrierId(): string {
    return 'FEDEX';
  }
}
```

### 2. Create FedEx auth

```typescript
// src/carriers/fedex/fedex-auth.ts
export class FedExAuth implements IAuth {
  async getAccessToken(): Promise<string> {
    // FedEx OAuth implementation
  }
  
  clearToken(): void {
    this.token = null;
  }
}
```

### 3. Create FedEx mapper

```typescript
// src/carriers/fedex/fedex-mapper.ts
export class FedExMapper {
  static toFedExRequest(request: RateRequest): FedExRateRequest {
    // Map to FedEx format
  }
  
  static toRateQuotes(response: FedExRateResponse): RateQuote[] {
    // Map from FedEx format
  }
}
```

### 4. Register with service

```typescript
const service = new ShippingService();
service.registerCarrier(new UPSCarrier());
service.registerCarrier(new FedExCarrier()); // New!
```

**No changes needed to existing UPS code!**

## Adding a New Operation (Label Purchase Example)

### 1. Add to carrier interface

```typescript
interface ICarrier {
  getRates(request: RateRequest): Promise<RateQuote[]>;
  purchaseLabel(request: LabelRequest): Promise<Label>; // New!
  getCarrierId(): string;
}
```

### 2. Implement in UPS carrier

```typescript
class UPSCarrier implements ICarrier {
  async purchaseLabel(request: LabelRequest): Promise<Label> {
    const token = await this.auth.getAccessToken();
    const upsRequest = UPSMapper.toLabelRequest(request);
    const response = await this.httpClient.post('/shipments/v2409/ship', upsRequest, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return UPSMapper.toLabel(response);
  }
}
```

### 3. Add to shipping service

```typescript
class ShippingService {
  async purchaseLabel(carrierId: string, request: LabelRequest): Promise<Label> {
    const carrier = this.carriers.get(carrierId);
    return carrier.purchaseLabel(request);
  }
}
```

## What Would I Improve With More Time

### 1. Retry Logic
- Implement exponential backoff for transient failures
- Configurable retry policies per operation
- Circuit breaker for failing carriers

### 2. Caching Layer
- Cache rate quotes for identical requests
- Configurable TTL per carrier
- Redis integration for distributed caching

### 3. Observability
- Structured logging (Winston/Pino)
- OpenTelemetry instrumentation
- Metrics (request counts, latency, error rates)
- Correlation IDs for request tracing

### 4. Advanced Features
- Batch rating (multiple requests in one call)
- Address validation before rating
- Service level mapping configuration
- Support for international shipments with customs info

### 5. Rate Limiting
- Client-side rate limiting to avoid 429s
- Token bucket algorithm
- Per-carrier rate limit configuration

### 6. Additional Operations
- Label purchase and void
- Package tracking
- Address validation
- Pickup scheduling

### 7. Configuration Management
- Support for multiple environments (dev, staging, prod)
- Dynamic carrier configuration
- Feature flags for gradual rollouts

### 8. Documentation
- OpenAPI/Swagger spec for the service
- Interactive API documentation
- More code examples and tutorials

### 9. Testing Enhancements
- Contract tests with Pact
- Load testing with Artillery/k6
- E2E tests against sandbox APIs
- Mutation testing for test quality

### 10. Developer Experience
- CLI tool for testing integrations
- Docker compose setup
- Postman collection generator
- Example implementations for common scenarios

## Technologies Used

- **TypeScript**: Type safety and better developer experience
- **Zod**: Runtime schema validation
- **Axios**: HTTP client with interceptor support
- **Vitest**: Fast, modern test runner
- **dotenv**: Environment variable management

## License

MIT