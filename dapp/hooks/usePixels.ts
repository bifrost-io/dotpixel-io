import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { bffGet, transformBffPixel, validatePixelsResponse, BFF_NO_DATA_CURSOR } from '@/lib/bff/client';
import type { BffPixelsResponse, BffPixelItem } from '@/lib/bff/client';
import { onInvalidate } from '@/lib/graphql/cacheInvalidation';

const POLL_INTERVAL = 30_000;
const DEBOUNCE_MS = 300;

export function usePixels(
  roundId: bigint,
  options?: { enabled?: boolean; pollInterval?: number; isHistorical?: boolean },
) {
  const { enabled = true, pollInterval = POLL_INTERVAL, isHistorical = false } = options || {};

  const [data, setData] = useState<BffPixelsResponse | null>(null);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastBoughtAtRef = useRef<string>('');
  // Map keyed by pixel id for O(1) incremental merge
  const pixelMapRef = useRef<Map<string, BffPixelItem> | null>(null);

  const fetchPixels = useCallback(async () => {
    if (!enabled) return;

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setFetching(true);
    try {
      const params: Record<string, string> = { round: roundId.toString() };
      const isIncremental = !!lastBoughtAtRef.current && !isHistorical;
      if (isIncremental) {
        params.sinceLastBoughtAt = lastBoughtAtRef.current;
      }

      const raw = await bffGet<BffPixelsResponse>(
        '/v1/full/all-pixels',
        params,
        { signal: controller.signal },
      );
      const result = validatePixelsResponse(raw);

      if (result.lastBoughtAt && result.lastBoughtAt !== BFF_NO_DATA_CURSOR) {
        lastBoughtAtRef.current = result.lastBoughtAt;
      }

      setError(null);

      if (isIncremental && pixelMapRef.current) {
        if (result.items.length === 0) return;
        // O(k) merge where k = number of changed pixels
        for (const item of result.items) {
          pixelMapRef.current.set(item.id, item);
        }
      } else {
        pixelMapRef.current = new Map(result.items.map(p => [p.id, p]));
      }

      const items = Array.from(pixelMapRef.current.values());
      const merged: BffPixelsResponse = {
        count: pixelMapRef.current.size,
        lastBoughtAt: lastBoughtAtRef.current !== '' ? lastBoughtAtRef.current : undefined,
        items,
      };

      setData(merged);
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      console.error('[usePixels] BFF fetch failed:', (err as Error).message);
      setError(err as Error);
    } finally {
      setFetching(false);
    }
  }, [roundId, enabled, isHistorical]);

  const debouncedFetch = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(fetchPixels, DEBOUNCE_MS);
  }, [fetchPixels]);

  // Initial fetch + polling
  useEffect(() => {
    if (!enabled) {
      setError(null);
      return;
    }
    lastBoughtAtRef.current = '';
    pixelMapRef.current = null;
    fetchPixels();
    const interval = pollInterval > 0 ? setInterval(fetchPixels, pollInterval) : null;
    return () => {
      if (interval) clearInterval(interval);
      abortRef.current?.abort();
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [fetchPixels, enabled, pollInterval]);

  // Event-driven refresh via invalidation system (skip for historical rounds)
  useEffect(() => {
    if (isHistorical) return;
    return onInvalidate('pixels', debouncedFetch);
  }, [debouncedFetch, isHistorical]);

  const pixels = useMemo(() => {
    if (!data?.items) return [];
    return data.items.map(transformBffPixel);
  }, [data]);

  return {
    pixels,
    fetching,
    error,
    reexecuteQuery: fetchPixels,
  };
}
