'use client';

import { useEffect } from 'react';
import { useReadContract, useWriteContract, useWaitForTransactionReceipt, useWatchContractEvent } from 'wagmi';
import { useChainId } from 'wagmi';
import { DOT_PIXEL_ABI, getContractAddress, hexToContractColor } from '@/lib/contracts';
import { onInvalidate } from '@/lib/graphql/cacheInvalidation';

// ─── Helpers ──────────────────────────────────────────────────────

function useContractConfig() {
  const chainId = useChainId();
  const contractAddress = getContractAddress(chainId, 'dotPixel');
  const isContractAvailable = !!contractAddress && contractAddress !== '0x0000000000000000000000000000000000000000';
  return { contractAddress, isContractAvailable, chainId };
}

// ─── Read Hooks ───────────────────────────────────────────────────

/** Read current round number */
export function useCurrentRound() {
  const { contractAddress, isContractAvailable } = useContractConfig();
  return useReadContract({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    functionName: 'currentRound',
    query: { enabled: isContractAvailable },
  });
}

/** Read pixel data: pixels(roundId, x, y) → { owner, price, color } */
export function usePixelData(roundId: bigint | undefined, x: number, y: number) {
  const { contractAddress, isContractAvailable } = useContractConfig();
  return useReadContract({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    functionName: 'pixels',
    args: [roundId ?? 0n, BigInt(x), BigInt(y)],
    query: { enabled: isContractAvailable && roundId !== undefined },
  });
}

/** Read fee amount for a single pixel */
export function usePixelPrice(x: number, y: number, enabled = true) {
  const { contractAddress, isContractAvailable } = useContractConfig();
  return useReadContract({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    functionName: 'getFeeAmount',
    args: [BigInt(x), BigInt(y)],
    query: { enabled: isContractAvailable && enabled },
  });
}

/** Fetch batch fee on-demand (imperative, chunked to avoid RPC gas limit) */
const FEE_CHUNK_SIZE = 100;

export async function fetchBatchFee(xs: bigint[], ys: bigint[], chainId: number): Promise<bigint> {
  const { readContract } = await import('wagmi/actions');
  const { wagmiConfig } = await import('@/lib/wagmi');

  const contractAddress = getContractAddress(chainId, 'dotPixel');
  if (!contractAddress) throw new Error('Contract address not found');

  // For small arrays, single call
  if (xs.length <= FEE_CHUNK_SIZE) {
    return await readContract(wagmiConfig, {
      address: contractAddress,
      abi: DOT_PIXEL_ABI,
      functionName: 'getAllFeeAmounts',
      args: [xs, ys],
    }) as bigint;
  }

  // For large arrays, chunk and sum
  const chunks: Promise<bigint>[] = [];
  for (let i = 0; i < xs.length; i += FEE_CHUNK_SIZE) {
    chunks.push(
      readContract(wagmiConfig, {
        address: contractAddress,
        abi: DOT_PIXEL_ABI,
        functionName: 'getAllFeeAmounts',
        args: [xs.slice(i, i + FEE_CHUNK_SIZE), ys.slice(i, i + FEE_CHUNK_SIZE)],
      }) as Promise<bigint>
    );
  }

  const results = await Promise.all(chunks);
  return results.reduce((sum, fee) => sum + fee, 0n);
}

/** Read player info: players(address) → { points, lastClaimedPeriod } */
export function usePlayerInfo(address: `0x${string}` | undefined) {
  const { contractAddress, isContractAvailable } = useContractConfig();
  const result = useReadContract({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    functionName: 'players',
    args: [address ?? '0x0000000000000000000000000000000000000000'],
    query: {
      enabled: isContractAvailable && !!address,
      refetchInterval: 15_000,
    },
  });

  useEffect(() => {
    return onInvalidate('pixel', () => result.refetch());
  }, [result.refetch]);

  return result;
}

/** Check if user is registered */
export function useIsRegistered(address: `0x${string}` | undefined) {
  const { contractAddress, isContractAvailable } = useContractConfig();
  return useReadContract({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    functionName: 'isRegistered',
    args: [address ?? '0x0000000000000000000000000000000000000000'],
    query: { enabled: isContractAvailable && !!address },
  });
}

/** Read FOMO reward pool for a round */
export function useFomoRewardPool(roundId: bigint | undefined) {
  const { contractAddress, isContractAvailable } = useContractConfig();
  const result = useReadContract({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    functionName: 'fomoRewardPools',
    args: [roundId ?? 0n],
    query: { enabled: isContractAvailable && roundId !== undefined },
  });
  useEffect(() => {
    return onInvalidate('gameState', () => result.refetch());
  }, [result.refetch]);
  return result;
}

/** Read pending contributor rewards */
export function usePendingRewards(address: `0x${string}` | undefined) {
  const { contractAddress, isContractAvailable } = useContractConfig();
  const result = useReadContract({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    functionName: 'getPendingRewards',
    args: [address ?? '0x0000000000000000000000000000000000000000'],
    query: {
      enabled: isContractAvailable && !!address,
      refetchInterval: 20_000,
    },
  });
  useEffect(() => {
    return onInvalidate('user', () => result.refetch());
  }, [result.refetch]);
  return result;
}

/** Read period snapshot data */
export function usePeriodSnapshot(periodIndex: bigint | undefined) {
  const { contractAddress, isContractAvailable } = useContractConfig();
  const result = useReadContract({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    functionName: 'periods',
    args: [periodIndex ?? 0n],
    query: { enabled: isContractAvailable && periodIndex !== undefined },
  });
  useEffect(() => {
    return onInvalidate('gameState', () => result.refetch());
  }, [result.refetch]);
  return result;
}

/** Read current period start timestamp */
export function useCurrentPeriodStart() {
  const { contractAddress, isContractAvailable } = useContractConfig();
  return useReadContract({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    functionName: 'currentPeriodStart',
    query: { enabled: isContractAvailable },
  });
}

/** Read current period index */
export function useCurrentPeriodIndex() {
  const { contractAddress, isContractAvailable } = useContractConfig();
  return useReadContract({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    functionName: 'currentPeriodIndex',
    query: { enabled: isContractAvailable },
  });
}

/** Read total bought amount for a round */
export function useTotalBoughtAmountRound(roundId: bigint | undefined) {
  const { contractAddress, isContractAvailable } = useContractConfig();
  const result = useReadContract({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    functionName: 'totalBoughtAmountRound',
    args: [roundId ?? 0n],
    query: { enabled: isContractAvailable && roundId !== undefined },
  });
  useEffect(() => {
    return onInvalidate('gameState', () => result.refetch());
  }, [result.refetch]);
  return result;
}

/** Read threshold values */
export function useThresholds() {
  const { contractAddress, isContractAvailable } = useContractConfig();
  const fomoPixelThreshold = useReadContract({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    functionName: 'fomoRewardPixelAmountThreshold',
    query: { enabled: isContractAvailable },
  });
  const fomoTimeThreshold = useReadContract({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    functionName: 'fomoRewardTimeThreshold',
    query: { enabled: isContractAvailable },
  });
  const contributorTimeThreshold = useReadContract({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    functionName: 'contributorRewardTimeThreshold',
    query: { enabled: isContractAvailable },
  });
  return { fomoPixelThreshold, fomoTimeThreshold, contributorTimeThreshold };
}

/** Check if pixel is already bought */
export function useIsAlreadyBought(x: number, y: number, enabled = true) {
  const { contractAddress, isContractAvailable } = useContractConfig();
  return useReadContract({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    functionName: 'isAlreadyBought',
    args: [BigInt(x), BigInt(y)],
    query: { enabled: isContractAvailable && enabled },
  });
}

/** Check if contributor reward pool is active for a round */
export function useIsActiveContributorRewardPool(roundId: bigint | undefined) {
  const { contractAddress, isContractAvailable } = useContractConfig();
  const result = useReadContract({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    functionName: 'isActiveContributorRewardPool',
    args: [roundId ?? 0n],
    query: { enabled: isContractAvailable && roundId !== undefined },
  });
  useEffect(() => {
    return onInvalidate('gameState', () => result.refetch());
  }, [result.refetch]);
  return result;
}

/** Read last buyer for a round */
export function useLastBuyer(roundId: bigint | undefined) {
  const { contractAddress, isContractAvailable } = useContractConfig();
  const result = useReadContract({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    functionName: 'lastBuyer',
    args: [roundId ?? 0n],
    query: { enabled: isContractAvailable && roundId !== undefined },
  });
  useEffect(() => {
    return onInvalidate('gameState', () => result.refetch());
  }, [result.refetch]);
  return result;
}

/** Read last bought time for a round */
export function useLastBoughtTime(roundId: bigint | undefined) {
  const { contractAddress, isContractAvailable } = useContractConfig();
  const result = useReadContract({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    functionName: 'lastBoughtTime',
    args: [roundId ?? 0n],
    query: { enabled: isContractAvailable && roundId !== undefined },
  });
  useEffect(() => {
    return onInvalidate('gameState', () => result.refetch());
  }, [result.refetch]);
  return result;
}

/** Read global last bought time (across all rounds), polls every 10s */
export function useGetLastBoughtTime() {
  const { contractAddress, isContractAvailable } = useContractConfig();
  const result = useReadContract({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    functionName: 'getLastBoughtTime',
    query: {
      enabled: isContractAvailable,
      refetchInterval: 10_000,
    },
  });

  useEffect(() => {
    return onInvalidate('pixel', () => result.refetch());
  }, [result.refetch]);

  return result;
}

/** Read inviter address for a user */
export function useInviter(address: `0x${string}` | undefined) {
  const { contractAddress, isContractAvailable } = useContractConfig();
  return useReadContract({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    functionName: 'inviter',
    args: [address ?? '0x0000000000000000000000000000000000000000'],
    query: { enabled: isContractAvailable && !!address },
  });
}

/** Read principal claimable for an address */
export function usePrincipalClaimable(address: `0x${string}` | undefined) {
  const { contractAddress, isContractAvailable } = useContractConfig();
  const result = useReadContract({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    functionName: 'principalClaimable',
    args: [address ?? '0x0000000000000000000000000000000000000000'],
    query: {
      enabled: isContractAvailable && !!address,
      refetchInterval: 20_000,
    },
  });
  useEffect(() => {
    return onInvalidate('claimable', () => result.refetch());
  }, [result.refetch]);
  return result;
}

/** Read premium claimable for an address */
export function usePremiumClaimable(address: `0x${string}` | undefined) {
  const { contractAddress, isContractAvailable } = useContractConfig();
  const result = useReadContract({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    functionName: 'premiumClaimable',
    args: [address ?? '0x0000000000000000000000000000000000000000'],
    query: {
      enabled: isContractAvailable && !!address,
      refetchInterval: 20_000,
    },
  });
  useEffect(() => {
    return onInvalidate('claimable', () => result.refetch());
  }, [result.refetch]);
  return result;
}

/** Read inviter reward claimable for an address */
export function useInviterRewardClaimable(address: `0x${string}` | undefined) {
  const { contractAddress, isContractAvailable } = useContractConfig();
  const result = useReadContract({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    functionName: 'inviterRewardClaimable',
    args: [address ?? '0x0000000000000000000000000000000000000000'],
    query: {
      enabled: isContractAvailable && !!address,
      refetchInterval: 20_000,
    },
  });
  useEffect(() => {
    return onInvalidate('claimable', () => result.refetch());
  }, [result.refetch]);
  return result;
}

// ─── Write Hooks ──────────────────────────────────────────────────

/** Generic write hook with tx receipt tracking */
function useDotPixelWrite() {
  const { contractAddress, isContractAvailable } = useContractConfig();
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });
  return { writeContract, contractAddress, isContractAvailable, hash, isPending, isConfirming, isSuccess, error, reset };
}

/** Register user with optional inviter */
export function useRegister() {
  const { writeContract, contractAddress, isContractAvailable, ...rest } = useDotPixelWrite();

  const register = (inviterAddress: `0x${string}` = '0x0000000000000000000000000000000000000000') => {
    if (!isContractAvailable || !contractAddress) return;
    writeContract({
      address: contractAddress,
      abi: DOT_PIXEL_ABI,
      functionName: 'register',
      args: [inviterAddress],
      // Let wagmi auto-estimate gas
    });
  };

  return { register, isContractAvailable, ...rest };
}

/** Batch buy pixels */
export function useBatchBuyPixels() {
  const { writeContract, contractAddress, isContractAvailable, ...rest } = useDotPixelWrite();

  const batchBuyPixels = (
    xs: bigint[],
    ys: bigint[],
    hexColors: string[],
    totalValue: bigint,
  ) => {
    if (!isContractAvailable || !contractAddress) return;
    const colors = hexColors.map(hexToContractColor);

    console.log('[useBatchBuyPixels] Submitting transaction:', {
      pixelCount: xs.length,
      contractAddress,
      totalValue: totalValue.toString(),
      colorsSample: colors.slice(0, 2),
    });

    writeContract({
      address: contractAddress,
      abi: DOT_PIXEL_ABI,
      functionName: 'batchBuyPixels',
      args: [xs, ys, colors],
      value: totalValue,
      // Let wagmi auto-estimate gas (like Forge tests do)
    });
  };

  return { batchBuyPixels, isContractAvailable, ...rest };
}


/** Claim contributor reward */
export function useClaimContributorReward() {
  const { writeContract, contractAddress, isContractAvailable, ...rest } = useDotPixelWrite();

  const claimContributorReward = () => {
    if (!isContractAvailable || !contractAddress) return;
    writeContract({
      address: contractAddress,
      abi: DOT_PIXEL_ABI,
      functionName: 'claimContributorReward',
      // Let wagmi auto-estimate gas (may iterate through periods)
    });
  };

  return { claimContributorReward, isContractAvailable, ...rest };
}

/** Trigger period snapshot */
export function useSnapshot() {
  const { writeContract, contractAddress, isContractAvailable, ...rest } = useDotPixelWrite();

  const snapshot = () => {
    if (!isContractAvailable || !contractAddress) return;
    writeContract({
      address: contractAddress,
      abi: DOT_PIXEL_ABI,
      functionName: 'snapshot',
      // Let wagmi auto-estimate gas
    });
  };

  return { snapshot, isContractAvailable, ...rest };
}

/** Claim accumulated pixel resale + inviter rewards */
export function useClaim() {
  const { writeContract, contractAddress, isContractAvailable, ...rest } = useDotPixelWrite();

  const claim = (claimableBalance: bigint) => {
    if (!isContractAvailable || !contractAddress) return;
    if (rest.isPending || rest.isConfirming) return;
    if (claimableBalance <= 0n) return;

    writeContract({
      address: contractAddress,
      abi: DOT_PIXEL_ABI,
      functionName: 'claim',
    });
  };

  return { claim, isContractAvailable, ...rest };
}

// ─── Event Hooks ──────────────────────────────────────────────────

/** Watch Registered events */
export function useWatchRegistered(onEvent: (logs: unknown[]) => void) {
  const { contractAddress, isContractAvailable } = useContractConfig();
  useWatchContractEvent({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    eventName: 'Registered',
    onLogs: onEvent,
    enabled: isContractAvailable,
  });
}

/** Watch ContributorRewardClaimed events */
export function useWatchContributorRewardClaimed(onEvent: (logs: unknown[]) => void) {
  const { contractAddress, isContractAvailable } = useContractConfig();
  useWatchContractEvent({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    eventName: 'ContributorRewardClaimed',
    onLogs: onEvent,
    enabled: isContractAvailable,
  });
}

/** Watch FomoRewardClaimed events */
export function useWatchFomoRewardClaimed(onEvent: (logs: unknown[]) => void) {
  const { contractAddress, isContractAvailable } = useContractConfig();
  useWatchContractEvent({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    eventName: 'FomoRewardClaimed',
    onLogs: onEvent,
    enabled: isContractAvailable,
  });
}

/** Watch PeriodFinalized events */
export function useWatchPeriodFinalized(onEvent: (logs: unknown[]) => void) {
  const { contractAddress, isContractAvailable } = useContractConfig();
  useWatchContractEvent({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    eventName: 'PeriodFinalized',
    onLogs: onEvent,
    enabled: isContractAvailable,
  });
}

/** Watch BatchPixelsBought events */
export function useWatchBatchPixelsBought(onEvent: (logs: unknown[]) => void) {
  const { contractAddress, isContractAvailable } = useContractConfig();
  useWatchContractEvent({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    eventName: 'BatchPixelsBought',
    onLogs: onEvent,
    enabled: isContractAvailable,
  });
}

/** Watch Claimed events */
export function useWatchClaimed(onEvent: (logs: unknown[]) => void) {
  const { contractAddress, isContractAvailable } = useContractConfig();
  useWatchContractEvent({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    eventName: 'Claimed',
    onLogs: onEvent,
    enabled: isContractAvailable,
  });
}

/** Watch ProtocolFeeClaimed events */
export function useWatchProtocolFeeClaimed(onEvent: (logs: unknown[]) => void) {
  const { contractAddress, isContractAvailable } = useContractConfig();
  useWatchContractEvent({
    address: contractAddress,
    abi: DOT_PIXEL_ABI,
    eventName: 'ProtocolFeeClaimed',
    onLogs: onEvent,
    enabled: isContractAvailable,
  });
}
