'use client';

import { useMemo, useEffect, useState, useCallback } from 'react';
import { bffGet } from '@/lib/bff/client';

interface BffInviteeItem {
  id: string;
  inviter: string;
  invitee: string;
  joinedAt: string;
  totalInviterReward: string;
  updatedAt: string;
}

interface BffInviterInviteeStatsResponse {
  count: number;
  items: BffInviteeItem[];
}

export interface ReferralEntry {
  address: string;
  joinedAt: number;
  totalInviterReward: bigint;
}

export function useInvitationData(address: string | undefined) {
  const [data, setData] = useState<BffInviterInviteeStatsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchData = useCallback(async (addr: string, signal: AbortSignal) => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await bffGet<BffInviterInviteeStatsResponse>(
        '/v1/full/inviter-invitee-stats',
        { inviter: addr },
        { signal },
      );
      setData(result);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setError(err as Error);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!address) {
      setData(null);
      return;
    }
    const controller = new AbortController();
    fetchData(address, controller.signal);
    return () => controller.abort();
  }, [address, fetchData]);

  const parsed = useMemo(() => {
    if (!data) {
      return {
        totalEarned: 0n,
        referrals: [] as ReferralEntry[],
      };
    }

    const referrals: ReferralEntry[] = data.items.map((item) => ({
      address: item.invitee,
      joinedAt: Number(item.joinedAt),
      totalInviterReward: BigInt(item.totalInviterReward),
    }));

    const totalEarned = referrals.reduce((sum, r) => sum + r.totalInviterReward, 0n);

    return { totalEarned, referrals };
  }, [data]);

  return { ...parsed, isLoading, error };
}
