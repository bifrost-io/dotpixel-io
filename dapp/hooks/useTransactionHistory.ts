import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { bffGet } from '@/lib/bff/client';
import { onInvalidate } from '@/lib/graphql/cacheInvalidation';

export interface TransactionEntry {
  type: 'buy' | 'sell';
  transactionHash: string;
  blockNumber: string;
  blockTimestamp: string;
  pixelCount: number;
  totalValue: bigint;
  counterparty?: string;
  totalInviterReward?: bigint;
  inviter?: string;
}

interface BffTxHistoryItem {
  type: 'buy' | 'sell';
  transactionHash: string;
  blockNumber: string;
  blockTimestamp: string;
  pixelCount: number;
  totalValue: string;
  counterparty?: string;
  totalInviterReward?: string;
  inviter?: string;
}

interface BffTxHistoryResponse {
  owner: string;
  items: BffTxHistoryItem[];
  truncated: boolean;
}

export function useTransactionHistory(userAddress: string | undefined) {
  const [data, setData] = useState<BffTxHistoryResponse | null>(null);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const fetchHistory = useCallback(async () => {
    if (!userAddress || !userAddress.startsWith('0x')) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setFetching(true);
    try {
      const raw = await bffGet<BffTxHistoryResponse>(
        '/v1/tx-history',
        { owner: userAddress.toLowerCase() },
        { signal: controller.signal },
      );
      setData(raw);
      setError(null);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setError(err instanceof Error ? err : new Error(String(err)));
    }
    if (!controller.signal.aborted) setFetching(false);
  }, [userAddress]);

  useEffect(() => {
    fetchHistory();
    return () => { abortRef.current?.abort(); };
  }, [fetchHistory]);

  useEffect(() => {
    return onInvalidate('transactions', fetchHistory);
  }, [fetchHistory]);

  // API returns items sorted by timestamp desc
  const transactions = useMemo(() => {
    if (!data?.items) return [];
    return data.items.map((item): TransactionEntry => ({
      type: item.type,
      transactionHash: item.transactionHash,
      blockNumber: item.blockNumber,
      blockTimestamp: item.blockTimestamp,
      pixelCount: item.pixelCount,
      totalValue: BigInt(item.totalValue),
      counterparty: item.counterparty,
      totalInviterReward: item.totalInviterReward ? BigInt(item.totalInviterReward) : undefined,
      inviter: item.inviter,
    }));
  }, [data]);

  return {
    transactions,
    fetching,
    error,
  };
}
