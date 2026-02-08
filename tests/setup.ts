
/**
 * Test setup and configuration
 */

// Set test environment
process.env.NODE_ENV = 'test';
process.env.UPS_CLIENT_ID = 'test_client_id';
process.env.UPS_CLIENT_SECRET = 'test_client_secret';
process.env.UPS_BASE_URL = 'https://test.ups.com/api';
process.env.UPS_AUTH_URL = 'https://test.ups.com/oauth/token';