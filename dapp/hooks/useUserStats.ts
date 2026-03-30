import { useMemo, useEffect } from 'react';
import { useQuery } from '@/lib/graphql/client';
import { isGraphQLEnabled } from '@/providers/GraphQLProvider';
import { onInvalidate } from '@/lib/graphql/cacheInvalidation';
import { toSubgraphAddress } from '@/lib/graphql/utils';
import type { UserQuery, UserQueryVariables } from '@/lib/graphql/types';

/**
 * Hook to fetch user statistics from GraphQL backend
 *
 * Fetches aggregated user data using the hybrid data strategy:
 * - GraphQL for historical aggregated stats (points, totals, counts)
 * - On-chain queries for real-time pending rewards (handled separately)
 *
 * Features:
 * - Automatic query based on user address
 * - Cache-and-network policy for optimal performance
 * - Typed data with GraphQL code generation
 *
 * @param address - User wallet address
 * @param options - Query options (enabled)
 * @returns urql query result with user stats
 */
export function useUserStats(
  address: string | undefined,
  options?: {
    enabled?: boolean;
  }
) {
  const { enabled = true } = options || {};

  // Disable GraphQL queries if feature flag is off
  const shouldQuery = enabled && isGraphQLEnabled();

  const subgraphAddr = toSubgraphAddress(address);

  type ExtQueryData = UserQuery & {
    contributorRewardClaimeds?: Array<{ totalReward: string }>;
    pixelPremiumDistributeds?: Array<{ lastPrice: string; premiumToSeller: string }>;
  };

  const [result, reexecuteQuery] = useQuery<ExtQueryData, UserQueryVariables & { user: string }>({
    query: `
      query User($id: ID!, $user: Bytes!) {
        user(id: $id) {
          id
          pixelCount
          totalBought
          totalSpent
          totalClaimed
          points
          registered
          inviter
          lastActive
          fomoRewardTotal
          fomoRewardClaimed
          fomoRewardUnclaimed
          fomoPrincipalTotal
        }
        contributorRewardClaimeds(
          where: { user: $user }
          first: 1000
        ) {
          totalReward
        }
        pixelPremiumDistributeds(
          where: { lastOwner: $user }
          first: 1000
        ) {
          lastPrice
          premiumToSeller
        }

      }
    `,
    variables: {
      id: subgraphAddr,
      user: subgraphAddr,
    },
    pause: !shouldQuery || !address,
  });

  // Transform user data for easier consumption
  const userStats = useMemo(() => {
    if (!result.data?.user) return null;

    const user = result.data.user;
    const extData = result.data as ExtQueryData;
    const contributorClaimed = extData.contributorRewardClaimeds?.reduce((sum, e) => sum + BigInt(e.totalReward || '0'), 0n) ?? 0n;
    const salesTotalAmount = extData.pixelPremiumDistributeds?.reduce((sum, e) => sum + BigInt(e.lastPrice || '0'), 0n) ?? 0n;
    const premiumDividendsTotal = extData.pixelPremiumDistributeds?.reduce((sum, e) => sum + BigInt(e.premiumToSeller || '0'), 0n) ?? 0n;
    return {
      address: user.id as `0x${string}`,
      pixelCount: user.pixelCount ?? 0,
      totalBought: user.totalBought ?? 0,
      totalSpent: BigInt(user.totalSpent || '0'),
      totalClaimed: BigInt(user.totalClaimed || '0'),
      points: BigInt(user.points || '0'),
      registered: user.registered,
      inviter: user.inviter ? (user.inviter as `0x${string}`) : null,
      lastActive: BigInt(user.lastActive || '0'),
      fomoRewardTotal: BigInt(user.fomoRewardTotal || '0'),
      fomoRewardClaimed: BigInt(user.fomoRewardClaimed || '0'),
      fomoRewardUnclaimed: BigInt(user.fomoRewardUnclaimed || '0'),
      fomoPrincipalTotal: BigInt(user.fomoPrincipalTotal || '0'),
      contributorRewardClaimed: contributorClaimed,
      salesTotalAmount,
      premiumDividendsTotal,
    };
  }, [result.data]);

  // Register cache invalidation callback
  // When triggered, refetch user data with network-only policy
  useEffect(() => {
    const cleanup = onInvalidate('user', () => {
      reexecuteQuery();
    });
    return cleanup;
  }, [reexecuteQuery]);

  return {
    userStats,
    fetching: result.fetching,
    error: result.error,
    stale: result.stale,
    reexecuteQuery,
  };
}
