'use client';

import { useCallback } from 'react';
import { useAccount, useChainId } from 'wagmi';
import { formatEther } from 'viem';
import { getTokenSymbol } from '@/lib/chains';
import { useToastStore } from '@/store/useToastStore';
import { useUserStore } from '@/store/useUserStore';
import { useCanvasStore } from '@/store/useCanvasStore';
import { useGameStore } from '@/store/useGameStore';
import {
  useWatchRegistered,
  useWatchContributorRewardClaimed,
  useWatchFomoRewardClaimed,
  useWatchPeriodFinalized,
  useWatchBatchPixelsBought,
  useWatchClaimed,
  useWatchProtocolFeeClaimed,
} from '@/hooks/useContract';
import { contractColorToHex } from '@/lib/contracts';
import { invalidateQueries } from '@/lib/graphql/cacheInvalidation';
import { shortAddr } from '@/lib/format';

// Event interfaces matching actual contract ABI

interface RegisteredLog {
  args: {
    user: `0x${string}`;
    inviter: `0x${string}`;
  };
  transactionHash: `0x${string}`;
}

interface ContributorRewardClaimedLog {
  args: {
    user: `0x${string}`;
    totalReward: bigint;
  };
  transactionHash: `0x${string}`;
}

interface FomoRewardClaimedLog {
  args: {
    user: `0x${string}`;
    totalReward: bigint;
  };
  transactionHash: `0x${string}`;
}

interface PeriodFinalizedLog {
  args: {
    periodIndex: bigint;
    totalPointsAtEnd: bigint;
    rewardPoolForThisPeriod: bigint;
  };
  transactionHash: `0x${string}`;
}

interface BatchPixelsBoughtLog {
  args: {
    user: `0x${string}`;
    round: bigint;
    inviter: `0x${string}`;
    x: readonly bigint[];
    y: readonly bigint[];
    colors: readonly { r: number; g: number; b: number }[];
    totalValue: bigint;
    totalInviterReward: bigint;
  };
  transactionHash: `0x${string}`;
}

interface ClaimedLog {
  args: {
    to: `0x${string}`;
    amount: bigint;
  };
  transactionHash: `0x${string}`;
}

interface ProtocolFeeClaimedLog {
  args: {
    to: `0x${string}`;
    amount: bigint;
  };
  transactionHash: `0x${string}`;
}

/**
 * Hook that watches contract events and triggers toast notifications.
 * Should be mounted once at app level (e.g., in layout or providers).
 */
export function useContractEvents() {
  const { address } = useAccount();
  const chainId = useChainId();
  const tokenSymbol = getTokenSymbol(chainId);
  const { addToast } = useToastStore();
  const { prependTransaction } = useUserStore();

  const onRegistered = useCallback(
    (logs: unknown[]) => {
      for (const log of logs as RegisteredLog[]) {
        const { user } = log.args;
        const isMe = address && user.toLowerCase() === address.toLowerCase();

        if (isMe) {
          addToast({
            type: 'success',
            title: 'Registration Successful',
            message: 'Welcome to DOTPixel!',
            txHash: log.transactionHash,
          });
        }
      }
    },
    [address, addToast],
  );

  const onContributorRewardClaimed = useCallback(
    (logs: unknown[]) => {
      for (const log of logs as ContributorRewardClaimedLog[]) {
        const { user, totalReward } = log.args;
        const isMe = address && user.toLowerCase() === address.toLowerCase();

        if (isMe) {
          // Invalidate user stats cache to refetch updated totalClaimed
          invalidateQueries('user');
          invalidateQueries('transactions'); // Refresh transaction history

          addToast({
            type: 'success',
            title: 'Contributor Reward Claimed',
            message: `You received ${formatEther(totalReward)} ${tokenSymbol} contributor reward`,
            txHash: log.transactionHash,
          });
          prependTransaction({
            id: log.transactionHash,
            time: new Date().toLocaleString(),
            action: 'Claim Contributor Reward',
            amount: `+${formatEther(totalReward)} ${tokenSymbol}`,
            status: 'Success',
            type: 'incoming',
            txHash: log.transactionHash,
          });
        }
      }
    },
    [address, addToast, prependTransaction, tokenSymbol],
  );

  const onFomoRewardClaimed = useCallback(
    (logs: unknown[]) => {
      for (const log of logs as FomoRewardClaimedLog[]) {
        const { user, totalReward } = log.args;
        const isMe = address && user.toLowerCase() === address.toLowerCase();

        if (isMe) {
          // Invalidate user stats cache to refetch updated totalClaimed
          invalidateQueries('user');
          invalidateQueries('transactions'); // Refresh transaction history

          addToast({
            type: 'success',
            title: 'FOMO Reward Claimed',
            message: `You received ${formatEther(totalReward)} ${tokenSymbol} FOMO reward`,
            txHash: log.transactionHash,
          });
          prependTransaction({
            id: log.transactionHash,
            time: new Date().toLocaleString(),
            action: 'Claim FOMO Reward',
            amount: `+${formatEther(totalReward)} ${tokenSymbol}`,
            status: 'Success',
            type: 'incoming',
            txHash: log.transactionHash,
          });
        }
      }
    },
    [address, addToast, prependTransaction, tokenSymbol],
  );

  const onPeriodFinalized = useCallback(
    (logs: unknown[]) => {
      for (const log of logs as PeriodFinalizedLog[]) {
        const { periodIndex, rewardPoolForThisPeriod } = log.args;
        addToast({
          type: 'info',
          title: 'Period Finalized',
          message: `Period #${periodIndex} ended. Pool: ${formatEther(rewardPoolForThisPeriod)} ${tokenSymbol}`,
          duration: 8000,
        });
      }
    },
    [addToast, tokenSymbol],
  );

  const onBatchPixelsBought = useCallback(
    (logs: unknown[]) => {
      const typedLogs = logs as BatchPixelsBoughtLog[];
      if (typedLogs.length === 0) return;

      // Round guard: skip canvas updates if viewing a different round
      const { selectedRoundId } = useGameStore.getState();
      const firstRound = typedLogs[0]?.args.round;
      if (selectedRoundId !== null && firstRound !== undefined && firstRound !== selectedRoundId) {
        return;
      }

      const myAddr = address?.toLowerCase();

      // Single setState for all logs + detect sold pixels
      const myPixelsSold: string[] = [];
      useCanvasStore.setState((state) => {
        const newPixels = new Map(state.pixels);
        let changed = false;
        for (const log of typedLogs) {
          const { user, x: xArr, y: yArr, colors: colorsArr } = log.args;
          const isMe = myAddr && user.toLowerCase() === myAddr;
          for (let i = 0; i < xArr.length; i++) {
            const xVal = xArr[i];
            const yVal = yArr[i];
            if (xVal < 0n || xVal > 999n || yVal < 0n || yVal > 999n) continue;
            const key = `${xVal},${yVal}`;
            const prevPixel = state.pixels.get(key);
            if (myAddr && prevPixel?.owner?.toLowerCase() === myAddr && user.toLowerCase() !== myAddr) {
              myPixelsSold.push(`(${xVal},${yVal})`);
            }
            const eventColor = colorsArr[i];
            const color = eventColor
              ? contractColorToHex(eventColor)
              : (prevPixel?.color ?? '#808080');
            newPixels.set(key, { x: Number(xVal), y: Number(yVal), color, owner: user });
            changed = true;
          }
        }
        return changed ? { pixels: newPixels } : {};
      });

      if (myPixelsSold.length > 0) {
        const pixelList = myPixelsSold.length <= 3 ? myPixelsSold.join(', ') : `${myPixelsSold.slice(0, 3).join(', ')}...`;
        addToast({
          type: 'success',
          title: 'Pixel Sold!',
          message: `Your pixel ${pixelList} was purchased. Earnings added to claimable balance.`,
          duration: 8000,
        });
      }

      // Toasts and transaction history per log
      for (const log of typedLogs) {
        const { user, x: xArr, totalValue } = log.args;
        const isMe = myAddr && user.toLowerCase() === myAddr;
        const count = xArr.length;
        const costStr = `${parseFloat(formatEther(totalValue)).toFixed(4)} ${tokenSymbol}`;

        if (isMe) {
          invalidateQueries('user');
          invalidateQueries('transactions');
          addToast({ type: 'success', title: 'Pixels Purchased', message: `You bought ${count} pixels for ${costStr}`, txHash: log.transactionHash });
          prependTransaction({
            id: log.transactionHash,
            time: new Date().toLocaleString(),
            action: `Batch Buy ${count} Pixels`,
            amount: `-${costStr}`,
            status: 'Success',
            type: 'outgoing',
            txHash: log.transactionHash,
          });
        } else {
          addToast({ type: 'info', title: 'Pixels Bought', message: `${shortAddr(user)} bought ${count} pixels for ${costStr}`, duration: 3000 });
        }
      }

      invalidateQueries('leaderboard');
      invalidateQueries('claimable');
      // NOTE: Do NOT invalidateQueries('pixels') here.
      // The direct canvas store write above already updates the UI immediately.
      // Triggering a BFF refetch causes a race condition: the BFF response may not
      // yet include the just-bought pixels, and the atomic replacement in useCanvasData
      // would overwrite them, causing pixel loss. The 30s polling will sync BFF data.
      invalidateQueries('gameState');
    },
    [address, addToast, prependTransaction, tokenSymbol],
  );

  const onClaimed = useCallback(
    (logs: unknown[]) => {
      for (const log of logs as ClaimedLog[]) {
        const { to, amount } = log.args;
        const isMe = address && to.toLowerCase() === address.toLowerCase();

        if (isMe) {
          invalidateQueries('user');
          invalidateQueries('claimable');
          invalidateQueries('transactions');
          invalidateQueries('gameState');

          addToast({
            type: 'success',
            title: 'Rewards Claimed',
            message: `You claimed ${formatEther(amount)} ${tokenSymbol}`,
            txHash: log.transactionHash,
          });
          prependTransaction({
            id: log.transactionHash,
            time: new Date().toLocaleString(),
            action: 'Claim Rewards',
            amount: `+${formatEther(amount)} ${tokenSymbol}`,
            status: 'Success',
            type: 'incoming',
            txHash: log.transactionHash,
          });
        }
      }
    },
    [address, addToast, prependTransaction, tokenSymbol],
  );

  const onProtocolFeeClaimed = useCallback(
    (logs: unknown[]) => {
      if (logs.length > 0) invalidateQueries('user');
    },
    [],
  );

  useWatchRegistered(onRegistered);
  useWatchContributorRewardClaimed(onContributorRewardClaimed);
  useWatchFomoRewardClaimed(onFomoRewardClaimed);
  useWatchPeriodFinalized(onPeriodFinalized);
  useWatchBatchPixelsBought(onBatchPixelsBought);
  useWatchClaimed(onClaimed);
  useWatchProtocolFeeClaimed(onProtocolFeeClaimed);
}
