"use client";

import { useState, useCallback, useRef } from "react";
import {
  readContract,
  writeContract,
  waitForTransactionReceipt,
} from "wagmi/actions";
import { wagmiConfig } from "@/lib/wagmi";
import {
  DOT_PIXEL_ABI,
  getContractAddress,
  hexToContractColor,
} from "@/lib/contracts";
import type {
  BatchStatus,
  BatchInfo,
} from "@/components/modals/BatchProgressModal";

// ─── Constants ───────────────────────────────────────────────────

export const BATCH_SIZE = 50;

// ─── Chunk Utility ───────────────────────────────────────────────

export interface PixelBatch {
  xs: bigint[];
  ys: bigint[];
  hexColors: string[];
}

/** Split pixel arrays into chunks of at most `size` */
export function chunkPixels(
  xs: bigint[],
  ys: bigint[],
  hexColors: string[],
  size: number = BATCH_SIZE,
): PixelBatch[] {
  const batches: PixelBatch[] = [];
  for (let i = 0; i < xs.length; i += size) {
    batches.push({
      xs: xs.slice(i, i + size),
      ys: ys.slice(i, i + size),
      hexColors: hexColors.slice(i, i + size),
    });
  }
  return batches;
}

// ─── Hook ────────────────────────────────────────────────────────

export interface BatchQueueState {
  batches: BatchInfo[];
  totalFee: bigint;
  totalPixels: number;
  isPreparing: boolean;
  isRunning: boolean;
  isAllDone: boolean;
}

interface UseBatchQueueReturn {
  state: BatchQueueState;
  start: (
    xs: bigint[],
    ys: bigint[],
    hexColors: string[],
    chainId: number,
  ) => Promise<void>;
  retryBatch: (index: number) => Promise<void>;
  retryAll: () => Promise<void>;
  cancel: () => void;
}

export function useBatchQueue(
  onBatchConfirmed?: (batchIndex: number, keys: string[]) => void,
): UseBatchQueueReturn {
  const [batches, setBatches] = useState<BatchInfo[]>([]);
  const [totalFee, setTotalFee] = useState<bigint>(0n);
  const [totalPixels, setTotalPixels] = useState(0);
  const [isPreparing, setIsPreparing] = useState(false);
  const [isRunning, setIsRunning] = useState(false);

  const cancelledRef = useRef(false);
  const chunksRef = useRef<PixelBatch[]>([]);
  const chainIdRef = useRef<number>(0);

  const isAllDone =
    batches.length > 0 && batches.every((b) => b.status === "confirmed");

  // Update a single batch's status
  const updateBatch = useCallback(
    (index: number, update: Partial<BatchInfo>) => {
      setBatches((prev) =>
        prev.map((b, i) => (i === index ? { ...b, ...update } : b)),
      );
    },
    [],
  );

  // Execute a single batch transaction
  const executeBatch = useCallback(
    async (batchIndex: number, chunk: PixelBatch, fee: bigint) => {
      const chainId = chainIdRef.current;
      const contractAddress = getContractAddress(chainId, "dotPixel");
      if (!contractAddress) throw new Error("Contract not available");

      // Signing
      updateBatch(batchIndex, { status: "signing" });

      const colors = chunk.hexColors.map(hexToContractColor);
      const hash = await writeContract(wagmiConfig, {
        address: contractAddress,
        abi: DOT_PIXEL_ABI,
        functionName: "batchBuyPixels",
        args: [chunk.xs, chunk.ys, colors],
        value: fee,
      });

      // Confirming
      updateBatch(batchIndex, { status: "confirming", txHash: hash });

      await waitForTransactionReceipt(wagmiConfig, { hash });

      // Confirmed
      updateBatch(batchIndex, { status: "confirmed" });

      // Notify parent to remove these pixels from pendingChanges
      if (onBatchConfirmed) {
        const keys = chunk.xs.map((x, i) => `${x},${chunk.ys[i]}`);
        onBatchConfirmed(batchIndex, keys);
      }
    },
    [updateBatch, onBatchConfirmed],
  );

  // Query fee for a single batch
  const queryBatchFee = useCallback(
    async (chunk: PixelBatch, chainId: number): Promise<bigint> => {
      const contractAddress = getContractAddress(chainId, "dotPixel");
      if (!contractAddress) throw new Error("Contract not available");

      const fee = (await readContract(wagmiConfig, {
        address: contractAddress,
        abi: DOT_PIXEL_ABI,
        functionName: "getAllFeeAmounts",
        args: [chunk.xs, chunk.ys],
      })) as bigint;

      return fee;
    },
    [],
  );

  // Run batches sequentially starting from a given index
  const runBatchesFrom = useCallback(
    async (startIndex: number) => {
      setIsRunning(true);
      cancelledRef.current = false;

      try {
        for (let i = startIndex; i < chunksRef.current.length; i++) {
          if (cancelledRef.current) break;

          // Skip already confirmed batches
          const currentBatches = await new Promise<BatchInfo[]>((resolve) => {
            setBatches((prev) => {
              resolve(prev);
              return prev;
            });
          });
          if (currentBatches[i]?.status === "confirmed") continue;

          try {
            await executeBatch(i, chunksRef.current[i], currentBatches[i].fee);
          } catch (error: unknown) {
            const message =
              error instanceof Error ? error.message : "Transaction failed";
            updateBatch(i, { status: "failed", error: message });
            break; // Stop on failure, user can retry
          }
        }
      } finally {
        setIsRunning(false);
      }
    },
    [executeBatch, updateBatch],
  );

  // Start the batch queue with pixel data
  const start = useCallback(
    async (
      xs: bigint[],
      ys: bigint[],
      hexColors: string[],
      chainId: number,
    ) => {
      const chunks = chunkPixels(xs, ys, hexColors);
      chunksRef.current = chunks;
      chainIdRef.current = chainId;

      // Query fees for all batches in parallel
      setIsPreparing(true);
      setTotalPixels(xs.length);

      try {
        const fees = await Promise.all(
          chunks.map((chunk) => queryBatchFee(chunk, chainId)),
        );

        const total = fees.reduce((sum, fee) => sum + fee, 0n);
        const batchInfos: BatchInfo[] = chunks.map((chunk, i) => ({
          index: i,
          pixelCount: chunk.xs.length,
          fee: fees[i],
          status: "pending" as const,
        }));

        setTotalFee(total);
        setBatches(batchInfos);
      } finally {
        setIsPreparing(false);
      }

      // Start executing from batch 0
      // Use setTimeout to ensure state is set before execution starts
      setTimeout(() => runBatchesFrom(0), 0);
    },
    [queryBatchFee, runBatchesFrom],
  );

  // Retry a single failed batch
  const retryBatch = useCallback(
    async (index: number) => {
      if (index < 0 || index >= chunksRef.current.length) return;

      setIsRunning(true);
      cancelledRef.current = false;

      try {
        // Re-query fee in case price changed
        const fee = await queryBatchFee(
          chunksRef.current[index],
          chainIdRef.current,
        );
        updateBatch(index, { fee, status: "pending", error: undefined });

        await executeBatch(index, chunksRef.current[index], fee);

        // After successful retry, continue with remaining pending batches
        const currentBatches = await new Promise<BatchInfo[]>((resolve) => {
          setBatches((prev) => {
            resolve(prev);
            return prev;
          });
        });

        // Find next non-confirmed batch after this one
        const nextPending = currentBatches.findIndex(
          (b, i) => i > index && b.status !== "confirmed",
        );
        if (nextPending !== -1 && !cancelledRef.current) {
          await runBatchesFrom(nextPending);
          return; // runBatchesFrom handles setIsRunning(false)
        }
      } catch (error: unknown) {
        const message =
          error instanceof Error ? error.message : "Transaction failed";
        updateBatch(index, { status: "failed", error: message });
      } finally {
        setIsRunning(false);
      }
    },
    [queryBatchFee, executeBatch, updateBatch, runBatchesFrom],
  );

  // Retry all failed/pending batches
  const retryAll = useCallback(async () => {
    // Reset all non-confirmed batches to pending
    setBatches((prev) =>
      prev.map((b) =>
        b.status !== "confirmed"
          ? { ...b, status: "pending" as const, error: undefined }
          : b,
      ),
    );

    const currentBatches = await new Promise<BatchInfo[]>((resolve) => {
      setBatches((prev) => {
        resolve(prev);
        return prev;
      });
    });

    const firstPending = currentBatches.findIndex(
      (b) => b.status !== "confirmed",
    );
    if (firstPending !== -1) {
      await runBatchesFrom(firstPending);
    }
  }, [runBatchesFrom]);

  // Cancel remaining batches
  const cancel = useCallback(() => {
    cancelledRef.current = true;
  }, []);

  return {
    state: {
      batches,
      totalFee,
      totalPixels,
      isPreparing,
      isRunning,
      isAllDone,
    },
    start,
    retryBatch,
    retryAll,
    cancel,
  };
}
