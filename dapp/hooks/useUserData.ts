'use client';

import { useMemo } from 'react';
import { useAccount } from 'wagmi';
import { usePlayerInfo, usePendingRewards, useIsRegistered } from '@/hooks/useContract';
import { useUserStats } from './useUserStats';
import { useReferralStats } from './useReferralStats';
import type { UserStats } from '@/types';

const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';

/**
 * Hook for fetching user data using hybrid strategy
 *
 * Strategy:
 * - GraphQL: Historical aggregated data (points, totals, counts)
 * - On-chain: Real-time pending rewards
 *
 * @returns User statistics and loading state
 */
export function useUserData(): {
  stats: UserStats;
  isLoading: boolean;
} {
  const { address } = useAccount();
  const addr = address as `0x${string}` | undefined;

  // GraphQL query for historical aggregated data
  const { userStats: graphqlStats, fetching: graphqlLoading } = useUserStats(address, {
    enabled: !!address,
  });

  // On-chain queries for real-time data
  const { data: playerInfo, isLoading: playerLoading } = usePlayerInfo(addr);
  const { data: pendingRewards, isLoading: rewardsLoading } = usePendingRewards(addr);
  const { data: isRegisteredOnChain, isLoading: registeredLoading } = useIsRegistered(addr);

  // Derived data from referrals
  const { referralCount } = useReferralStats(address);

  const onChainPoints = playerInfo
    ? (playerInfo as readonly [bigint, bigint])[0]
    : undefined;
  const lastClaimedPeriod = playerInfo
    ? (playerInfo as readonly [bigint, bigint])[1]
    : 0n;

  // Merge GraphQL historical data with on-chain real-time data
  const stats: UserStats = useMemo(() => {
    if (!graphqlStats) {
      // Fallback to minimal data if GraphQL unavailable
      return {
        totalPoints: onChainPoints ?? 0n,
        pixelCount: 0,
        totalBought: 0,
        totalSpent: 0n,
        totalClaimed: 0n,
        isRegistered: isRegisteredOnChain ?? false,
        inviterAddress: null,
        fomoRewardTotal: 0n,
        fomoRewardClaimed: 0n,
        fomoRewardUnclaimed: 0n,
        fomoPrincipalTotal: 0n,
        contributorRewardClaimed: 0n,
        salesTotalAmount: 0n,
        premiumDividendsTotal: 0n,
        claimTotalAmount: 0n,
        pendingRewards: pendingRewards ?? 0n,
        lastClaimedPeriod,
      };
    }

    return {
      // From GraphQL (historical aggregated)
      totalPoints: onChainPoints ?? graphqlStats.points,
      pixelCount: graphqlStats.pixelCount,
      totalBought: graphqlStats.totalBought,
      totalSpent: graphqlStats.totalSpent,
      totalClaimed: graphqlStats.totalClaimed,
      isRegistered: isRegisteredOnChain ?? graphqlStats.registered,
      inviterAddress:
        graphqlStats.inviter && graphqlStats.inviter !== ZERO_ADDRESS
          ? graphqlStats.inviter
          : null,
      // Fomo rewards (from GraphQL)
      fomoRewardTotal: graphqlStats.fomoRewardTotal ?? 0n,
      fomoRewardClaimed: graphqlStats.fomoRewardClaimed ?? 0n,
      fomoRewardUnclaimed: graphqlStats.fomoRewardUnclaimed ?? 0n,
      fomoPrincipalTotal: graphqlStats.fomoPrincipalTotal ?? 0n,
      contributorRewardClaimed: graphqlStats.contributorRewardClaimed ?? 0n,
      salesTotalAmount: graphqlStats.salesTotalAmount ?? 0n,
      premiumDividendsTotal: graphqlStats.premiumDividendsTotal ?? 0n,
      claimTotalAmount: 0n,
      // From on-chain (real-time)
      pendingRewards: pendingRewards ?? 0n,
      lastClaimedPeriod,
      // Derived data (from referrals)
      referralCount,
    };
  }, [graphqlStats, pendingRewards, lastClaimedPeriod, referralCount, isRegisteredOnChain, onChainPoints]);

  return {
    stats,
    isLoading: graphqlLoading || playerLoading || rewardsLoading || registeredLoading,
  };
}
