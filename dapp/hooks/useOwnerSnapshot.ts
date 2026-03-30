import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { bffGet } from '@/lib/bff/client';
import { onInvalidate } from '@/lib/graphql/cacheInvalidation';

interface SnapshotItem {
  id: string;
  owner: string;
  round: string;
  pixelCount: number;
  totalPrice: string;
  updatedAt: string;
}

interface SnapshotResponse {
  owner: string;
  items: SnapshotItem[];
}

export function useOwnerSnapshot(ownerAddress: string | undefined) {
  const [data, setData] = useState<SnapshotResponse | null>(null);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const fetch_ = useCallback(async () => {
    if (!ownerAddress || !ownerAddress.startsWith('0x')) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setFetching(true);
    try {
      const raw = await bffGet<SnapshotResponse>(
        '/v1/pixel-owner-snapshot',
        { owner: ownerAddress.toLowerCase() },
        { signal: controller.signal },
      );
      setData(raw);
      setError(null);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setError(err instanceof Error ? err : new Error(String(err)));
    }
    if (!controller.signal.aborted) setFetching(false);
  }, [ownerAddress]);

  useEffect(() => {
    fetch_();
    return () => { abortRef.current?.abort(); };
  }, [fetch_]);

  useEffect(() => {
    return onInvalidate('pixels', fetch_);
  }, [fetch_]);

  const snapshot = useMemo(() => {
    if (!data?.items?.length) return null;
    return data.items.reduce((latest, item) =>
      Number(item.round) > Number(latest.round) ? item : latest
    );
  }, [data]);

  return {
    pixelCount: snapshot?.pixelCount ?? 0,
    totalPrice: snapshot ? BigInt(snapshot.totalPrice) : 0n,
    round: snapshot ? Number(snapshot.round) : null,
    fetching,
    error,
  };
}
