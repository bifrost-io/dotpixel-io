import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { bffGet, transformBffPixel, validatePixelsResponse } from '@/lib/bff/client';
import type { BffPixelsResponse } from '@/lib/bff/client';
import { onInvalidate } from '@/lib/graphql/cacheInvalidation';

const DEBOUNCE_MS = 300;

export function useOwnerPixels(
  ownerAddress: string | undefined,
  roundId: bigint,
) {
  const [data, setData] = useState<BffPixelsResponse | null>(null);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchPixels = useCallback(async () => {
    if (!ownerAddress || !ownerAddress.startsWith('0x')) return;

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setFetching(true);
    try {
      const raw = await bffGet<BffPixelsResponse>(
        '/v1/full/pixels',
        { owner: ownerAddress.toLowerCase(), round: roundId.toString() },
        { signal: controller.signal },
      );
      const result = validatePixelsResponse(raw);
      setData(result);
      setError(null);
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      setError(err as Error);
    } finally {
      setFetching(false);
    }
  }, [ownerAddress, roundId]);

  const debouncedFetch = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(fetchPixels, DEBOUNCE_MS);
  }, [fetchPixels]);

  useEffect(() => {
    fetchPixels();
    return () => {
      abortRef.current?.abort();
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [fetchPixels]);

  useEffect(() => {
    return onInvalidate('pixels', debouncedFetch);
  }, [debouncedFetch]);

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
