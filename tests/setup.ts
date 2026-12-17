import '@testing-library/jest-dom/vitest';
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import { server } from './server';
import { resetDb } from '@/mocks/db';

// jsdom has no ResizeObserver; Recharts' ResponsiveContainer needs one.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

// Node 25+ exposes a stub global localStorage without methods unless --localstorage-file is set.
if (typeof globalThis.localStorage?.clear !== 'function') {
  const store = new Map<string, string>();
  const memoryStorage: Storage = {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    removeItem: (k: string) => {
      store.delete(k);
    },
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
  };
  Object.defineProperty(globalThis, 'localStorage', { value: memoryStorage, configurable: true, writable: true });
}

// On Node 24+ with jsdom, window.AbortSignal is from jsdom's realm and rejected by undici's Request/fetch.
try {
  new Request('http://localhost', { signal: new AbortController().signal });
} catch {
  const NativeRequest = globalThis.Request;
  const NativeFetch = globalThis.fetch;
  const stripSignal = (init?: RequestInit): RequestInit | undefined => {
    if (!init || !('signal' in init)) return init;
    const { signal: _s, ...rest } = init;
    void _s;
    return rest;
  };
  globalThis.Request = class PatchedRequest extends NativeRequest {
    constructor(input: RequestInfo | URL, init?: RequestInit) {
      super(input, stripSignal(init));
    }
  };
  globalThis.fetch = (input: RequestInfo | URL, init?: RequestInit) => NativeFetch(input, stripSignal(init));
}

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  localStorage.clear();
  // no artificial latency in tests
  localStorage.setItem('sac.mockApi', JSON.stringify({ latencyMs: 0, errorRate: 0 }));
  resetDb();
});
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());
