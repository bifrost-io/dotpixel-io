'use client';

import { useEffect, useMemo } from 'react';
import { useGameStore } from '@/store';
import {
  useCurrentRound,
  useFomoRewardPool,
  useLastBuyer,
  useGetLastBoughtTime,
  useTotalBoughtAmountRound,
  useThresholds,
  useCurrentPeriodStart,
  useIsActiveContributorRewardPool,
  useCurrentPeriodIndex,
  usePeriodSnapshot,
} from '@/hooks/useContract';
import type { GlobalGameState } from '@/types';

/**
 * Hook that fetches real on-chain game state and manages countdowns.
 * Chain data is refetched every 10 seconds; countdowns tick locally every second.
 */
export function useGameState(): GlobalGameState {
  const roundTimeLeft = useGameStore((s) => s.roundTimeLeft);
  const snapshotTimeLeft = useGameStore((s) => s.snapshotTimeLeft);
  const setCountdowns = useGameStore((s) => s.setCountdowns);
  const startTimer = useGameStore((s) => s.startTimer);
  const stopTimer = useGameStore((s) => s.stopTimer);

  // Chain reads
  const { data: roundId } = useCurrentRound();
  const { data: fomoRewardPool } = useFomoRewardPool(roundId);
  const { data: lastBuyer } = useLastBuyer(roundId);
  const { data: lastBoughtTime } = useGetLastBoughtTime();
  const { data: totalBoughtAmount } = useTotalBoughtAmountRound(roundId);
  const { data: isContributorPoolActive } = useIsActiveContributorRewardPool(roundId);
  const { data: currentPeriodStart } = useCurrentPeriodStart();
  const { data: currentPeriodIndex } = useCurrentPeriodIndex();
  const { data: periodSnapshot } = usePeriodSnapshot(currentPeriodIndex);
  const { fomoPixelThreshold, fomoTimeThreshold, contributorTimeThreshold } = useThresholds();

  const fomoPixelThresholdVal = fomoPixelThreshold.data;
  const fomoTimeThresholdVal = fomoTimeThreshold.data;
  const contributorTimeThresholdVal = contributorTimeThreshold.data;

  // Determine if FOMO is active
  const isFomoActive = useMemo(() => {
    if (totalBoughtAmount === undefined || fomoPixelThresholdVal === undefined) return false;
    return totalBoughtAmount > fomoPixelThresholdVal;
  }, [totalBoughtAmount, fomoPixelThresholdVal]);

  // Compute countdowns from chain data
  useEffect(() => {
    const now = BigInt(Math.floor(Date.now() / 1000));

    let roundTime = -1;
    if (isFomoActive && lastBoughtTime !== undefined && fomoTimeThresholdVal !== undefined) {
      const deadline = lastBoughtTime + fomoTimeThresholdVal;
      roundTime = deadline > now ? Number(deadline - now) : 0;
    }

    let snapshotTime = -1;
    if (isContributorPoolActive && currentPeriodStart !== undefined && contributorTimeThresholdVal !== undefined) {
      const deadline = currentPeriodStart + contributorTimeThresholdVal;
      snapshotTime = deadline > now ? Number(deadline - now) : 0;
    }

    setCountdowns(roundTime, snapshotTime);
  }, [isFomoActive, lastBoughtTime, fomoTimeThresholdVal, isContributorPoolActive, currentPeriodStart, contributorTimeThresholdVal, setCountdowns]);

  // Start/stop timer
  useEffect(() => {
    startTimer();
    return () => stopTimer();
  }, [startTimer, stopTimer]);

  return {
    roundReady: roundId !== undefined,
    roundId: roundId ?? 0n,
    fomoRewardPool: fomoRewardPool ?? 0n,
    contributorRewardPool: periodSnapshot ? (periodSnapshot as readonly [bigint, bigint, bigint, bigint, boolean])[1] : 0n,
    roundTimeLeft,
    snapshotTimeLeft,
    lastPainter: lastBuyer ?? '0x0',
    totalBoughtAmount: totalBoughtAmount ?? 0n,
    fomoPixelThreshold: fomoPixelThresholdVal ?? 0n,
    isFomoActive,
    isContributorPoolActive: isContributorPoolActive ?? false,
  };
}
