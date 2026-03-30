'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Pixel, ToolType, PurchaseDetails } from '@/types';

interface CanvasStore {
  // Pixel state (persisted)
  pixels: Map<string, Pixel>;
  pendingChanges: Set<string>;
  pendingOriginals: Map<string, Pixel | undefined>;
  isConfirmingPaint: boolean;
  lastPurchaseDetails: PurchaseDetails;

  // View state (NOT persisted — excluded from partialize)
  scale: number;
  offset: { x: number; y: number };
  containerSize: { width: number; height: number };
  hoveredCoords: { x: number; y: number } | null;

  // Computed
  pendingPixelCount: number;
  totalCost: number;

  // Pixel actions
  handlePaint: (coords: { x: number; y: number }[], currentTool: string, selectedColor: string) => void;
  confirmPaint: () => Promise<boolean>;
  clearPending: () => void;
  removePendingBatch: (keys: string[]) => void;
  initializePixels: () => void;

  // View actions
  setScale: (scale: number) => void;
  setOffset: (offset: { x: number; y: number } | ((prev: { x: number; y: number }) => { x: number; y: number })) => void;
  setContainerSize: (size: { width: number; height: number }) => void;
  setHoveredCoords: (coords: { x: number; y: number } | null) => void;

  // Zoom actions (formerly in GameCanvasHandle)
  zoomIn: () => void;
  zoomOut: () => void;
  centerView: () => void;
  focusOnPixel: (x: number, y: number) => void;
}

import { CONTRACT_CONSTANTS } from '@/lib/contracts';

const BOARD_SIZE = CONTRACT_CONSTANTS.CANVAS_SIZE;

// Helper to serialize/deserialize Map and Set for persistence
const mapReplacer = (_key: string, value: unknown) => {
  if (value instanceof Map) {
    return { __type: 'Map', value: Array.from(value.entries()) };
  }
  if (value instanceof Set) {
    return { __type: 'Set', value: Array.from(value) };
  }
  return value;
};

const mapReviver = (_key: string, value: unknown) => {
  if (value && typeof value === 'object' && '__type' in value) {
    const typedValue = value as { __type: string; value: unknown };
    if (typedValue.__type === 'Map') {
      return new Map(typedValue.value as Iterable<readonly [unknown, unknown]>);
    }
    if (typedValue.__type === 'Set') {
      return new Set(typedValue.value as Iterable<unknown>);
    }
  }
  return value;
};

// Debounced viewport save to localStorage (500ms)
let viewportSaveTimer: ReturnType<typeof setTimeout> | null = null;
function debouncedSaveViewport(scale: number, offset: { x: number; y: number }) {
  if (viewportSaveTimer) clearTimeout(viewportSaveTimer);
  viewportSaveTimer = setTimeout(() => {
    try {
      localStorage.setItem('dotpixel-viewport', JSON.stringify({ scale, offset }));
    } catch {
      // localStorage full or unavailable
    }
  }, 500);
}

export function loadSavedViewport(): { scale: number; offset: { x: number; y: number } } | null {
  try {
    const raw = localStorage.getItem('dotpixel-viewport');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed.scale === 'number' && parsed.offset) return parsed;
  } catch {
    // Corrupted or unavailable
  }
  return null;
}

function applyZoom(
  get: () => CanvasStore,
  set: (partial: Partial<CanvasStore>) => void,
  factor: number
) {
  const { scale, offset, containerSize } = get();
  const center = { x: containerSize.width / 2, y: containerSize.height / 2 };
  const newScale = Math.min(Math.max(scale * factor, 0.1), 200);
  const scaleRatio = newScale / scale;
  const newOffset = {
    x: center.x - (center.x - offset.x) * scaleRatio,
    y: center.y - (center.y - offset.y) * scaleRatio,
  };
  set({ scale: newScale, offset: newOffset });
  debouncedSaveViewport(newScale, newOffset);
}

export const useCanvasStore = create<CanvasStore>()(
  persist(
    (set, get) => ({
      // Initial pixel state
      pixels: new Map<string, Pixel>(),
      pendingChanges: new Set<string>(),
      pendingOriginals: new Map<string, Pixel | undefined>(),
      isConfirmingPaint: false,
      lastPurchaseDetails: { count: 0, cost: 0n },

      // Initial view state (will be overwritten on mount)
      scale: 1,
      offset: { x: 0, y: 0 },
      containerSize: { width: 0, height: 0 },
      hoveredCoords: null,

      // Computed
      get pendingPixelCount() {
        return get().pendingChanges.size;
      },
      get totalCost() {
        return parseFloat((get().pendingChanges.size * 0.1).toFixed(1));
      },

      initializePixels: () => {
        const state = get();
        if (state.pixels.size > 0) return;

        const map = new Map<string, Pixel>();
        const cx = 500;
        const cy = 500;
        const add = (x: number, y: number, c: string) =>
          map.set(`${x},${y}`, { x, y, color: c, owner: 'System' });

        const heart = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
        heart.forEach((r, dy) =>
          r.split('').forEach((c, dx) => c === '1' && add(cx - 12 + dx, cy - 5 + dy, '#E6007A'))
        );

        set({ pixels: map });
      },

      handlePaint: (coords, currentTool, selectedColor) => {
        set((state) => {
          const newPixels = new Map(state.pixels);
          const newPending = new Set(state.pendingChanges);
          const newOriginals = new Map(state.pendingOriginals);

          let hasChanges = false;

          coords.forEach(({ x, y }) => {
            const key = `${x},${y}`;

            if (currentTool === 'ERASER') {
              if (newPending.has(key)) {
                newPending.delete(key);
                const originalPixel = newOriginals.get(key);
                if (originalPixel) {
                  newPixels.set(key, originalPixel);
                } else {
                  newPixels.delete(key);
                }
                newOriginals.delete(key);
                hasChanges = true;
              }
            } else {
              if (!newPending.has(key)) {
                const currentPixel = newPixels.get(key);
                if (currentPixel) {
                  newOriginals.set(key, { ...currentPixel });
                } else {
                  newOriginals.set(key, undefined);
                }
                newPending.add(key);
              }
              newPixels.set(key, {
                x,
                y,
                color: selectedColor,
                owner: 'You',
              });
              hasChanges = true;
            }
          });

          if (hasChanges) {
            return {
              pixels: newPixels,
              pendingChanges: newPending,
              pendingOriginals: newOriginals,
            };
          }
          return state;
        });
      },

      confirmPaint: async () => {
        const { pendingChanges } = get();
        const pendingPixelCount = pendingChanges.size;
        if (pendingPixelCount === 0) return false;

        set({ isConfirmingPaint: true });
        const currentCost = parseFloat((pendingPixelCount * 0.1).toFixed(1));

        await new Promise((resolve) => setTimeout(resolve, 3000));

        set({
          isConfirmingPaint: false,
          lastPurchaseDetails: { count: pendingPixelCount, cost: BigInt(Math.round(currentCost * 1e18)) },
          pendingChanges: new Set(),
          pendingOriginals: new Map(),
        });

        return true;
      },

      clearPending: () => {
        const { pendingChanges, pendingOriginals, pixels } = get();
        if (pendingChanges.size === 0) return;

        const newPixels = new Map(pixels);
        pendingChanges.forEach((key) => {
          const original = pendingOriginals.get(key);
          if (original) {
            newPixels.set(key, original);
          } else {
            newPixels.delete(key);
          }
        });

        set({
          pixels: newPixels,
          pendingChanges: new Set(),
          pendingOriginals: new Map(),
        });
      },

      removePendingBatch: (keys: string[]) => {
        const { pendingChanges, pendingOriginals } = get();
        const newPending = new Set(pendingChanges);
        const newOriginals = new Map(pendingOriginals);

        for (const key of keys) {
          newPending.delete(key);
          newOriginals.delete(key);
        }

        set({
          pendingChanges: newPending,
          pendingOriginals: newOriginals,
        });
      },

      // --- View actions ---
      setScale: (newScale) => {
        set({ scale: newScale });
        debouncedSaveViewport(newScale, get().offset);
      },

      setOffset: (offsetOrFn) => {
        const current = get().offset;
        const newOffset = typeof offsetOrFn === 'function' ? offsetOrFn(current) : offsetOrFn;
        set({ offset: newOffset });
        debouncedSaveViewport(get().scale, newOffset);
      },

      setContainerSize: (size) => {
        set({ containerSize: size });
      },

      setHoveredCoords: (coords) => {
        set({ hoveredCoords: coords });
      },

      // --- Zoom actions ---
      zoomIn: () => applyZoom(get, set, 1.2),
      zoomOut: () => applyZoom(get, set, 1 / 1.2),

      centerView: () => {
        const { containerSize } = get();
        if (containerSize.width === 0) return;
        const margin = 40;
        const availW = containerSize.width - margin * 2;
        const availH = containerSize.height - margin * 2;
        const scaleX = availW / BOARD_SIZE;
        const scaleY = availH / BOARD_SIZE;
        const fitScale = Math.min(scaleX, scaleY);

        set({
          scale: fitScale,
          offset: {
            x: (containerSize.width - BOARD_SIZE * fitScale) / 2,
            y: (containerSize.height - BOARD_SIZE * fitScale) / 2,
          },
        });
        debouncedSaveViewport(fitScale, get().offset);
      },

      focusOnPixel: (x, y) => {
        const { containerSize } = get();
        if (containerSize.width === 0) return;
        const focusScale = 20;
        set({
          scale: focusScale,
          offset: {
            x: containerSize.width / 2 - x * focusScale - focusScale / 2,
            y: containerSize.height / 2 - y * focusScale - focusScale / 2,
          },
        });
        debouncedSaveViewport(focusScale, get().offset);
      },
    }),
    {
      name: 'dotpixel-canvas-storage',
      storage: createJSONStorage(() => {
        if (typeof window === 'undefined') {
          return {
            getItem: () => null,
            setItem: () => {},
            removeItem: () => {},
          };
        }
        return {
          getItem: (name) => {
            const str = localStorage.getItem(name);
            if (!str) return null;
            return JSON.parse(str, mapReviver);
          },
          setItem: (name, value) => {
            localStorage.setItem(name, JSON.stringify(value, mapReplacer));
          },
          removeItem: (name) => {
            localStorage.removeItem(name);
          },
        };
      }),
      // CRITICAL: Exclude view state from persist to avoid high-frequency localStorage writes
      partialize: (state) => ({
        pixels: state.pixels,
        pendingChanges: state.pendingChanges,
        pendingOriginals: state.pendingOriginals,
      }),
    }
  )
);
