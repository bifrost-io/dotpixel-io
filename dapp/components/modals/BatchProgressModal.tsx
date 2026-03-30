'use client';

import { useState } from 'react';
import { useModalStore } from '@/store';
import { useWallet } from '@/hooks/useWallet';
import { Portal } from '@/components/Portal';
import { formatPAS } from '@/lib/format';

// Batch status types
export type BatchStatus = 'pending' | 'signing' | 'confirming' | 'confirmed' | 'failed';

export interface BatchInfo {
  index: number;
  pixelCount: number;
  fee: bigint;
  status: BatchStatus;
  txHash?: string;
  error?: string;
}

interface BatchProgressModalProps {
  batches: BatchInfo[];
  totalPixels: number;
  totalFee: bigint;
  onRetryBatch: (index: number) => void;
  onRetryAll: () => void;
  onCancel: () => void;
  onClose: () => void;
}

/** Get status icon and color for a batch */
function getBatchStatusDisplay(status: BatchStatus) {
  switch (status) {
    case 'pending':
      return { icon: 'hourglass_empty', color: 'text-gray-400', bg: 'bg-gray-100 dark:bg-gray-800', label: 'Pending' };
    case 'signing':
      return { icon: '', color: 'text-yellow-500', bg: 'bg-yellow-50 dark:bg-yellow-900/20', label: 'Signing', spinner: 'border-yellow-500' };
    case 'confirming':
      return { icon: '', color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20', label: 'Confirming', spinner: 'border-blue-500' };
    case 'confirmed':
      return { icon: 'check_circle', color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-900/20', label: 'Confirmed' };
    case 'failed':
      return { icon: 'error', color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-900/20', label: 'Failed' };
  }
}

export function BatchProgressModal({
  batches,
  totalPixels,
  totalFee,
  onRetryBatch,
  onRetryAll,
  onCancel,
  onClose,
}: BatchProgressModalProps) {
  const { tokenSymbol } = useWallet();

  const completedBatches = batches.filter(b => b.status === 'confirmed').length;
  const failedBatches = batches.filter(b => b.status === 'failed').length;
  const completedPixels = batches
    .filter(b => b.status === 'confirmed')
    .reduce((sum, b) => sum + b.pixelCount, 0);
  const isAllDone = completedBatches === batches.length;
  const hasFailures = failedBatches > 0;
  const isProcessing = batches.some(b => b.status === 'signing' || b.status === 'confirming');
  const hasPending = batches.some(b => b.status === 'pending');
  const hasUnfinished = hasFailures || hasPending;

  const progressPercent = batches.length > 0 ? Math.round((completedBatches / batches.length) * 100) : 0;

  return (
    <Portal>
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-surface-light dark:bg-surface-dark border-4 border-black w-[480px] max-w-[95%] shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] relative flex flex-col max-h-[80vh] animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-primary px-4 py-3 font-display font-bold text-lg uppercase tracking-widest flex justify-between items-center border-b-4 border-black shrink-0">
          <span className="text-white drop-shadow-md">Batch Signing</span>
          {!isProcessing && (
            <button
              onClick={onClose}
              className="bg-black text-white w-8 h-8 flex items-center justify-center border-2 border-white shadow-[2px_2px_0_0_rgba(0,0,0,0.5)] hover:bg-gray-800 active:translate-y-[2px] active:shadow-none transition-all group"
            >
              <span className="font-bold text-sm font-sans group-hover:scale-110 transition-transform">X</span>
            </button>
          )}
        </div>

        {/* Summary */}
        <div className="px-4 pt-4 pb-3 border-b-2 border-gray-200 dark:border-gray-700 shrink-0">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <div className="text-xs text-gray-500 font-bold uppercase">Total Pixels</div>
              <div className="text-lg font-bold font-numbers text-black dark:text-white">{totalPixels}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 font-bold uppercase">Batches</div>
              <div className="text-lg font-bold font-numbers text-black dark:text-white">{completedBatches}/{batches.length}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 font-bold uppercase">Total Cost</div>
              <div className="text-lg font-bold font-numbers text-primary">{formatPAS(totalFee)} {tokenSymbol}</div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-3">
            <div className="w-full h-3 bg-gray-200 dark:bg-gray-700 border-2 border-black overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ease-out ${
                  hasFailures ? 'bg-yellow-500' : 'bg-green-500'
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-xs text-gray-500 font-numbers">{completedPixels}/{totalPixels} pixels</span>
              <span className="text-xs text-gray-500 font-numbers">{progressPercent}%</span>
            </div>
          </div>
        </div>

        {/* Batch List */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2 min-h-0">
          {batches.map((batch) => {
            const display = getBatchStatusDisplay(batch.status);
            return (
              <div
                key={batch.index}
                className={`flex items-center gap-3 p-3 border-2 border-black ${display.bg} transition-colors`}
              >
                {/* Status Icon */}
                {display.spinner ? (
                  <span className={`inline-block w-5 h-5 border-2 ${display.spinner} border-t-transparent rounded-full animate-spin shrink-0`} />
                ) : (
                  <span className={`material-icons text-xl ${display.color} shrink-0`}>
                    {display.icon}
                  </span>
                )}

                {/* Batch Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-black dark:text-white font-numbers">
                      Batch {batch.index + 1}/{batches.length}
                    </span>
                    <span className={`text-xs font-bold uppercase ${display.color}`}>
                      {display.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span className="text-sm font-bold text-gray-600 dark:text-gray-300 font-numbers">
                      {batch.pixelCount} pixels
                    </span>
                    <span className="text-sm font-bold text-gray-400">|</span>
                    <span className="text-sm font-bold text-gray-600 dark:text-gray-300 font-numbers">
                      {formatPAS(batch.fee)} {tokenSymbol}
                    </span>
                  </div>
                  {batch.error && (
                    <div className="text-xs text-red-500 mt-1 truncate" title={batch.error}>
                      {batch.error}
                    </div>
                  )}
                </div>

                {/* Retry Button for failed batches */}
                {batch.status === 'failed' && (
                  <button
                    onClick={() => onRetryBatch(batch.index)}
                    className="px-3 py-1.5 bg-primary text-white text-xs font-bold uppercase border-2 border-black shadow-pixel active:shadow-none active:translate-y-0.5 hover:bg-primary-hover transition-all shrink-0"
                  >
                    Retry
                  </button>
                )}

                {/* Confirmed checkmark with tx link placeholder */}
                {batch.status === 'confirmed' && batch.txHash && (
                  <span className="text-xs text-green-600 font-display truncate max-w-[80px]" title={batch.txHash}>
                    {batch.txHash.slice(0, 6)}...
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-3 border-t-2 border-gray-200 dark:border-gray-700 space-y-2 shrink-0">
          {isAllDone ? (
            <button
              onClick={onClose}
              className="w-full py-3 bg-green-500 text-white font-bold border-2 border-black shadow-pixel active:shadow-none active:translate-y-1 hover:bg-green-600 transition-all text-sm uppercase tracking-wide"
            >
              Done
            </button>
          ) : (
            <>
              {hasUnfinished && !isProcessing && (
                <button
                  onClick={onRetryAll}
                  className="w-full py-3 bg-primary text-white font-bold border-2 border-black shadow-pixel active:shadow-none active:translate-y-1 hover:bg-primary-hover transition-all text-sm uppercase tracking-wide"
                >
                  Continue Remaining
                </button>
              )}
              {isProcessing ? (
                <div className="w-full py-3 flex items-center justify-center gap-2 text-gray-500 text-sm">
                  <span className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full"></span>
                  Processing...
                </div>
              ) : (
                <button
                  onClick={() => { onCancel(); onClose(); }}
                  className="w-full py-2 bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 font-bold border-2 border-black hover:bg-gray-300 dark:hover:bg-gray-600 transition-all text-xs uppercase tracking-wide"
                >
                  Cancel Remaining
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
    </Portal>
  );
}
