import type { LeaderboardEntry } from './useLeaderboard';

/**
 * Pure function to calculate user rank from leaderboard entries.
 * Used by GameSidebar which shares one useLeaderboard call for both display and rank.
 */
export function calculateUserRank(
  address: string | undefined,
  entries: LeaderboardEntry[],
): { rank: number } | null {
  if (!address || entries.length === 0) return null;

  const userIndex = entries.findIndex(
    (entry) => entry.address.toLowerCase() === address.toLowerCase()
  );

  if (userIndex === -1) return null;

  return { rank: userIndex + 1 };
}
