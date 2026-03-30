'use client';

import { useState, useEffect, useCallback } from 'react';
import { bffGet } from '@/lib/bff/client';
import { onInvalidate } from '@/lib/graphql/cacheInvalidation';

interface RewardSummaryResponse {
  user: string;
  summary: {
    contributorClaimedTotal: string;
    inviterRewardTotal: string;
    inviterRewardClaimedTotal: string;
    premiumRewardTotal: string;
    premiumClaimedTotal: string;
    principalTotal: string;
    principalClaimedTotal: string;
  };
}

export interface RewardSummary {
  premiumTotal: bigint;
  premiumClaimed: bigint;
  referralTotal: bigint;
  referralClaimed: bigint;
  salesTotal: bigint;
  salesClaimed: bigint;
  contributorClaimed: bigint;
}

const EMPTY: RewardSummary = {
  premiumTotal: 0n,
  premiumClaimed: 0n,
  referralTotal: 0n,
  referralClaimed: 0n,
  salesTotal: 0n,
  salesClaimed: 0n,
  contributorClaimed: 0n,
};

export function useRewardSummary(address: string | undefined) {
  const [data, setData] = useState<RewardSummary>(EMPTY);
  const [isLoading, setIsLoading] = useState(false);

  const fetchData = useCallback(async () => {
    if (!address) {
      setData(EMPTY);
      return;
    }
    setIsLoading(true);
    try {
      const res = await bffGet<RewardSummaryResponse>(
        '/v1/user-reward-summary',
        { user: address },
      );
      const s = res.summary;
      setData({
        premiumTotal: BigInt(s.premiumRewardTotal || '0'),
        premiumClaimed: BigInt(s.premiumClaimedTotal || '0'),
        referralTotal: BigInt(s.inviterRewardTotal || '0'),
        referralClaimed: BigInt(s.inviterRewardClaimedTotal || '0'),
        salesTotal: BigInt(s.principalTotal || '0'),
        salesClaimed: BigInt(s.principalClaimedTotal || '0'),
        contributorClaimed: BigInt(s.contributorClaimedTotal || '0'),
      });
    } catch (err) {
      console.error('[RewardSummary] Error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [address]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Refetch on cache invalidation
  useEffect(() => {
    const cleanupUser = onInvalidate('user', () => fetchData());
    const cleanupTx = onInvalidate('transactions', () => fetchData());
    return () => {
      cleanupUser();
      cleanupTx();
    };
  }, [fetchData]);

  return { rewardSummary: data, isLoading, refetch: fetchData };
}
