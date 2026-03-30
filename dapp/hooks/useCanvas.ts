'use client';

import { useCanvasStore } from '@/store';

/**
 * Convenience hook for canvas operations
 * Wraps useCanvasStore with a cleaner API
 */
export function useCanvas() {
  const store = useCanvasStore();

  return {
    pixels: store.pixels,
    pendingChanges: store.pendingChanges,
    pendingPixelCount: store.pendingChanges.size,
    totalCost: parseFloat((store.pendingChanges.size * 0.1).toFixed(1)),
    isConfirmingPaint: store.isConfirmingPaint,
    lastPurchaseDetails: store.lastPurchaseDetails,

    handlePaint: store.handlePaint,
    confirmPaint: store.confirmPaint,
    clearPending: store.clearPending,
    initializePixels: store.initializePixels,
  };
}
