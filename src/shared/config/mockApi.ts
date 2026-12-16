/**
 * Behaviour of the mock backend (MSW), adjustable at runtime from Settings → Developer.
 * Lets the demo show loading and error states on demand.
 */
export interface MockApiConfig {
  latencyMs: number;
  errorRate: number;
}

export const DEFAULT_MOCK_CONFIG: MockApiConfig = { latencyMs: 450, errorRate: 0 };
