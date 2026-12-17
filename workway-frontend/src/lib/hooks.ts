import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage } from "../api/client";

/** Loads data once (and again when reload() is called). */
export function useAsync<T>(loader: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const latest = useRef(0);

  const reload = useCallback(async () => {
    // Only the newest request may update the screen (fast filter changes can finish out of order).
    const id = ++latest.current;
    setLoading(true);
    setError(null);
    try {
      const value = await loaderRef.current();
      if (id === latest.current) setData(value);
      return value;
    } catch (err) {
      if (id === latest.current) setError(errorMessage(err));
      return null;
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, setData, error, loading, reload };
}

/** Opens a Blob (PDF, image) from an authenticated endpoint in a new tab. */
export function openBlob(blob: Blob) {
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank", "noopener");
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Returns the value after it stopped changing for `ms` milliseconds (for search boxes). */
export function useDebounced<T>(value: T, ms = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), ms);
    return () => window.clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}
