import { useMemo, useEffect, useState } from 'react';
import { useQuery } from '@/lib/graphql/client';
import { isGraphQLEnabled } from '@/providers/GraphQLProvider';
import { onInvalidate } from '@/lib/graphql/cacheInvalidation';
import type { UsersQuery, UsersQueryVariables } from '@/lib/graphql/types';

/**
 * Sort dimension for leaderboard
 */
export type LeaderboardSortBy = 'points' | 'pixelCount' | 'totalSpent';

/**
 * Leaderboard entry with formatted data
 */
export interface LeaderboardEntry {
  address: `0x${string}`;
  points: bigint;
  pixelCount: number;
  totalBought: number;
  totalSpent: bigint;
  rank: number;
}

/**
 * Hook to fetch leaderboard data from GraphQL backend
 *
 * Features:
 * - Multi-dimensional sorting (points, pixelCount, totalSpent)
 * - Pagination support (default 100 per page)
 * - Automatic rank calculation
 * - Cache invalidation on user actions
 *
 * @param options - Query options (sortBy, page, pageSize)
 * @returns Leaderboard entries and query state
 */
export function useLeaderboard(options?: {
  sortBy?: LeaderboardSortBy;
  page?: number;
  pageSize?: number;
  pause?: boolean;
}) {
  const { sortBy = 'points', page = 0, pageSize = 100, pause = false } = options || {};
  const [currentSortBy, setCurrentSortBy] = useState<LeaderboardSortBy>(sortBy);

  const skip = page * pageSize;

  // Disable GraphQL queries if feature flag is off
  const shouldQuery = isGraphQLEnabled();

  const [result, reexecuteQuery] = useQuery<UsersQuery, UsersQueryVariables>({
    query: `
      query Users(
        $first: Int
        $skip: Int
        $orderBy: User_orderBy
        $orderDirection: OrderDirection
      ) {
        users(
          first: $first
          skip: $skip
          orderBy: $orderBy
          orderDirection: $orderDirection
        ) {
          id
          points
          pixelCount
          totalBought
          totalSpent
        }
      }
    `,
    variables: {
      first: pageSize,
      skip,
      orderBy: currentSortBy as unknown as UsersQueryVariables['orderBy'],
      orderDirection: 'desc' as unknown as UsersQueryVariables['orderDirection'],
    },
    pause: !shouldQuery || pause,
  });

  // Transform users to leaderboard entries with ranks
  const entries = useMemo(() => {
    if (!result.data?.users) return [];

    return result.data.users.map((user, index) => ({
      address: user.id as `0x${string}`,
      points: BigInt(user.points),
      pixelCount: user.pixelCount,
      totalBought: user.totalBought,
      totalSpent: BigInt(user.totalSpent),
      rank: skip + index + 1, // Calculate rank based on page and position
    }));
  }, [result.data, skip]);

  // Register cache invalidation callback
  useEffect(() => {
    const cleanup = onInvalidate('leaderboard', () => {
      reexecuteQuery();
    });
    return cleanup;
  }, [reexecuteQuery]);

  // Update sort when prop changes
  useEffect(() => {
    setCurrentSortBy(sortBy);
  }, [sortBy]);

  return {
    entries,
    fetching: result.fetching,
    error: result.error,
    stale: result.stale,
    reexecuteQuery,
    currentSortBy,
    setSort: setCurrentSortBy,
  };
}
