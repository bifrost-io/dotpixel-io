/** @deprecated Use useInvitationData instead. This hook will be removed in a future version. */

import { useMemo, useEffect } from 'react';
import { useQuery } from '@/lib/graphql/client';
import { isGraphQLEnabled } from '@/providers/GraphQLProvider';
import { onInvalidate } from '@/lib/graphql/cacheInvalidation';
import { toSubgraphAddress } from '@/lib/graphql/utils';

/**
 * GraphQL query response type
 */
interface ReferralStatsQuery {
  users: Array<{
    id: string;
  }>;
}

/**
 * GraphQL query variables type
 */
interface ReferralStatsQueryVariables {
  inviter: string;
}

/**
 * Hook to fetch user referral statistics from GraphQL backend
 *
 * Queries the number of users who registered with this address as inviter.
 * Used to display referral count in the Invitation Rewards card.
 *
 * Features:
 * - Counts users where inviter matches the address
 * - Auto-refetch on cache invalidation
 * - Graceful fallback when GraphQL disabled
 *
 * @param address - User wallet address (inviter)
 * @returns Referral count and loading state
 * @deprecated Use useInvitationData instead. This hook will be removed in a future version.
 */
export function useReferralStats(address?: string) {
  // Disable GraphQL queries if feature flag is off
  const shouldQuery = isGraphQLEnabled();

  const [result, reexecuteQuery] = useQuery<
    ReferralStatsQuery,
    ReferralStatsQueryVariables
  >({
    query: `
      query ReferralStats($inviter: Bytes!) {
        users(where: { inviter: $inviter }) {
          id
        }
      }
    `,
    variables: {
      inviter: toSubgraphAddress(address),
    },
    pause: !shouldQuery || !address,
  });

  // Calculate referral count
  const referralCount = useMemo(() => {
    return result.data?.users?.length || 0;
  }, [result.data]);

  // Register cache invalidation callback
  useEffect(() => {
    const cleanup = onInvalidate('user', () => {
      reexecuteQuery();
    });
    return cleanup;
  }, [reexecuteQuery]);

  return {
    referralCount,
    isLoading: result.fetching,
    error: result.error,
  };
}
