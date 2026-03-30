'use client';

import { useEffect, useCallback, useState, useRef } from 'react';
import { getContractEvents, getBlockNumber } from 'viem/actions';
import { useChainId } from 'wagmi';
import { useCanvasStore } from '@/store';
import { useToastStore } from '@/store/useToastStore';
import { usePixels } from './usePixels';
import { wagmiConfig } from '@/lib/wagmi';
import { DOT_PIXEL_ABI, getContractAddress } from '@/lib/contracts';
import { BffError } from '@/lib/bff/client';
import type { Pixel } from '@/types';

async function loadPixelsFromEvents(chainId: number, roundId: bigint): Promise<Map<string, Pixel>> {
  const contractAddress = getContractAddress(chainId, 'dotPixel');
  if (!contractAddress) return new Map();

  const client = wagmiConfig.getClient({ chainId: chainId as 420420417 | 420420421 });
  const pixelMap = new Map<string, Pixel>();

  const BLOCK_RANGE = 2000n;
  const latestBlock = await getBlockNumber(client);
  let fromBlock = latestBlock > 50000n ? latestBlock - 50000n : 0n;

  while (fromBlock <= latestBlock) {
    const toBlock = fromBlock + BLOCK_RANGE > latestBlock ? latestBlock : fromBlock + BLOCK_RANGE;

    try {
      const logs = await getContractEvents(client, {
        address: contractAddress,
        abi: DOT_PIXEL_ABI,
        eventName: 'BatchPixelsBought',
        fromBlock,
        toBlock,
      });

      for (const log of logs) {
        const { user, round, x: xArr, y: yArr, colors } = log.args as {
          user: `0x${string}`;
          inviter: `0x${string}`;
          round: bigint;
          x: bigint[];
          y: bigint[];
          colors: Array<{ r: number; g: number; b: number }>;
          totalValue: bigint;
          totalInviterReward: bigint;
        };

        if (round !== roundId) continue;

        for (let i = 0; i < xArr.length; i++) {
          const x = xArr[i];
          const y = yArr[i];
          const c = colors[i];
          const key = `${x},${y}`;
          const hexColor = c
            ? `#${c.r.toString(16).padStart(2, '0')}${c.g.toString(16).padStart(2, '0')}${c.b.toString(16).padStart(2, '0')}`.toUpperCase()
            : '#FFFFFF';

          pixelMap.set(key, {
            x: Number(x),
            y: Number(y),
            color: hexColor,
            owner: user,
          });
        }
      }
    } catch (err) {
      console.warn(`[Event Scan] Error scanning blocks ${fromBlock}-${toBlock}:`, err);
    }

    fromBlock = toBlock + 1n;
  }

  return pixelMap;
}

export function useCanvasData(
  roundId: bigint,
  options?: { isHistorical?: boolean; enabled?: boolean },
) {
  const { isHistorical = false, enabled = true } = options || {};
  const chainId = useChainId();
  const { addToast } = useToastStore();
  const [useFallback, setUseFallback] = useState(false);
  const [fallbackLoading, setFallbackLoading] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const isTransitioningRef = useRef(false);
  isTransitioningRef.current = isTransitioning;
  const fallbackAttempted = useRef(false);
  const roundIdRef = useRef(roundId);

  // Track active roundId for race condition protection
  roundIdRef.current = roundId;

  // Reset state and clear stale pixels when switching rounds
  useEffect(() => {
    if (!enabled) return;
    setUseFallback(false);
    fallbackAttempted.current = false;
    setIsTransitioning(true);
    useCanvasStore.setState({
      pixels: new Map(),
      pendingChanges: new Set(),
      pendingOriginals: new Map(),
    });
  }, [roundId, enabled]);

  const { pixels, fetching, error, reexecuteQuery } = usePixels(roundId, {
    enabled: enabled && !useFallback,
    pollInterval: isHistorical ? 0 : undefined,
    isHistorical,
  });

  const prevPixelsRef = useRef(pixels);
  useEffect(() => {
    // Skip if pixels reference hasn't changed (no new data yet)
    if (pixels === prevPixelsRef.current) return;
    prevPixelsRef.current = pixels;

    // Race condition guard: discard if roundId has changed since request
    if (roundIdRef.current !== roundId) return;

    const pixelMap = new Map<string, Pixel>();
    pixels.forEach((pixel) => {
      const key = `${pixel.x},${pixel.y}`;
      pixelMap.set(key, {
        x: Number(pixel.x),
        y: Number(pixel.y),
        color: rgbToHex(pixel.colorR, pixel.colorG, pixel.colorB),
        owner: pixel.owner,
      });
    });

    // Atomic replacement: preserve pending changes only for live round
    useCanvasStore.setState((state) => {
      if (!isHistorical && state.pendingChanges.size > 0) {
        for (const key of state.pendingChanges) {
          const current = state.pixels.get(key);
          if (current) {
            pixelMap.set(key, current);
          }
        }
      }
      return {
        pixels: pixelMap,
        ...(isHistorical ? {} : {
          pendingChanges: state.pendingChanges,
          pendingOriginals: state.pendingOriginals,
        }),
      };
    });

    setIsTransitioning(false);
  }, [pixels, roundId, isHistorical]);

  // Only trigger fallback on retryable errors (5xx / timeout), not 4xx
  useEffect(() => {
    if (!error || useFallback) return;
    const isRetryable = (error instanceof BffError && error.retryable) || error.name === 'AbortError';
    if (!isRetryable) return;

    setUseFallback(true);
    addToast({
      type: 'warning',
      title: 'Backend Unavailable',
      message: 'Loading data from blockchain. This may take longer.',
      duration: 5000,
    });
  }, [error, useFallback, addToast]);

  useEffect(() => {
    if (!useFallback || fallbackAttempted.current) return;
    fallbackAttempted.current = true;

    setFallbackLoading(true);
    const activeRoundId = roundId;
    loadPixelsFromEvents(chainId, roundId)
      .then((pixelMap) => {
        // Race condition guard: discard if round changed during scan
        if (roundIdRef.current !== activeRoundId) return;

        if (pixelMap.size > 0) {
          useCanvasStore.setState((state) => ({
            pixels: pixelMap,
            pendingChanges: isHistorical ? new Set() : state.pendingChanges,
            pendingOriginals: isHistorical ? new Map() : state.pendingOriginals,
          }));
          addToast({
            type: 'success',
            title: 'Canvas Loaded',
            message: `Loaded ${pixelMap.size} pixels from blockchain.`,
            duration: 3000,
          });
        }
        setIsTransitioning(false);
      })
      .catch((err) => {
        if (roundIdRef.current !== activeRoundId) return;
        console.error('[Canvas Data] Event scan failed:', err);
        addToast({
          type: 'error',
          title: 'Loading Failed',
          message: 'Could not load canvas data from blockchain.',
          duration: 5000,
        });
        setIsTransitioning(false);
      })
      .finally(() => {
        setFallbackLoading(false);
      });
  }, [useFallback, chainId, roundId, addToast, isHistorical]);

  // Handle BFF error for transition state reset
  useEffect(() => {
    if (error && isTransitioningRef.current) {
      setIsTransitioning(false);
    }
  }, [error]);

  return {
    loading: fetching || fallbackLoading,
    error: error?.message,
    pixelCount: pixels.length || useCanvasStore.getState().pixels.size,
    invalidateCache: reexecuteQuery,
    useFallback,
    rawPixels: pixels,
    isTransitioning,
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}
