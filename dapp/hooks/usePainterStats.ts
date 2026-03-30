import { useState, useEffect, useRef, useMemo } from 'react';
import { bffGet } from '@/lib/bff/client';

interface PainterStatsResponse {
  totalUserCount: number;
  addressCountPerRound: Record<string, number>;
}

const POLL_INTERVAL = 60_000;
const EMPTY_ROUND_MAP: Record<string, number> = {};

export function usePainterStats() {
  const [data, setData] = useState<PainterStatsResponse | null>(null);
  const [fetching, setFetching] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const prevJsonRef = useRef<string>('');

  useEffect(() => {
    const fetchStats = async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setFetching(true);
      try {
        const result = await bffGet<PainterStatsResponse>(
          '/v1/participant-address-stats',
          undefined,
          { signal: controller.signal },
        );
        const json = JSON.stringify(result);
        if (json !== prevJsonRef.current) {
          prevJsonRef.current = json;
          setData(result);
        }
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        console.error('[usePainterStats] fetch failed:', (err as Error).message);
      } finally {
        setFetching(false);
      }
    };

    fetchStats();
    const interval = setInterval(fetchStats, POLL_INTERVAL);
    return () => {
      clearInterval(interval);
      abortRef.current?.abort();
    };
  }, []);

  const paintersPerRound = useMemo(
    () => data?.addressCountPerRound ?? EMPTY_ROUND_MAP,
    [data],
  );

  return {
    totalPainters: data?.totalUserCount ?? 0,
    paintersPerRound,
    fetching,
  };
}
