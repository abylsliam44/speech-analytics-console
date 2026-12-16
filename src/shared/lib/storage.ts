/**
 * Thin, failure-tolerant wrapper over localStorage. Storage can be unavailable
 * (private mode, quota, SSR/tests), so every call is guarded.
 */
export const storage = {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = globalThis.localStorage?.getItem(key);
      return raw ? ({ ...fallbackObject(fallback), ...JSON.parse(raw) } as T) : fallback;
    } catch {
      return fallback;
    }
  },
  set<T>(key: string, value: T): void {
    try {
      globalThis.localStorage?.setItem(key, JSON.stringify(value));
    } catch {
      /* ignore quota / availability errors */
    }
  },
  remove(key: string): void {
    try {
      globalThis.localStorage?.removeItem(key);
    } catch {
      /* ignore */
    }
  },
};

function fallbackObject<T>(fallback: T): object {
  return typeof fallback === 'object' && fallback !== null && !Array.isArray(fallback) ? fallback : {};
}

export const STORAGE_KEYS = {
  session: 'sac.session',
  settings: 'sac.settings',
  mockApi: 'sac.mockApi',
} as const;
