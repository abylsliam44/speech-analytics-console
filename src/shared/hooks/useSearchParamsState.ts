import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Keeps a flat object of filters in the URL query string, so filtered views are
 * shareable and survive reloads. Values equal to the defaults are omitted from the URL.
 */
export function useSearchParamsState<T extends Record<string, string | number>>(
  defaults: T,
): [T, (patch: Partial<T>) => void] {
  const [params, setParams] = useSearchParams();

  const state = useMemo(() => {
    const result = { ...defaults };
    for (const key of Object.keys(defaults) as (keyof T)[]) {
      const raw = params.get(String(key));
      if (raw === null) continue;
      const def = defaults[key];
      result[key] = (typeof def === 'number' ? Number(raw) || def : raw) as T[keyof T];
    }
    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- defaults are static per call site
  }, [params]);

  const update = useCallback(
    (patch: Partial<T>) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(patch)) {
            if (value === undefined || value === defaults[key]) next.delete(key);
            else next.set(key, String(value));
          }
          return next;
        },
        { replace: true },
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setParams],
  );

  return [state, update];
}
