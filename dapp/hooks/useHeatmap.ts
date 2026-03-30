import { useMemo } from 'react';

export interface HeatmapPixel {
  x: number;
  y: number;
  buyCount: number;
  intensity: number;
}

export interface HeatmapColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

interface PixelWithBuyCount {
  x: number | bigint;
  y: number | bigint;
  buyCount: number;
}

/**
 * Hook to compute heatmap data from pixel data
 *
 * Accepts pixel array directly (from usePixels) to avoid duplicate BFF requests.
 * Applies logarithmic scaling for better visual differentiation.
 */
export function useHeatmap(pixels: PixelWithBuyCount[]) {
  const heatmapData = useMemo(() => {
    if (!pixels || pixels.length === 0) {
      return { pixels: [] as HeatmapPixel[], minBuyCount: 0, maxBuyCount: 0 };
    }

    let minBuyCount = Infinity;
    let maxBuyCount = -Infinity;

    pixels.forEach((pixel) => {
      const count = pixel.buyCount;
      if (count < minBuyCount) minBuyCount = count;
      if (count > maxBuyCount) maxBuyCount = count;
    });

    if (minBuyCount === maxBuyCount) {
      maxBuyCount = minBuyCount + 1;
    }

    const logMin = Math.log(minBuyCount || 1);
    const logMax = Math.log(maxBuyCount);
    const logRange = logMax - logMin || 1;

    const heatmapPixels: HeatmapPixel[] = pixels.map((pixel) => {
      const intensity = (Math.log(pixel.buyCount || 1) - logMin) / logRange;

      return {
        x: Number(pixel.x),
        y: Number(pixel.y),
        buyCount: pixel.buyCount,
        intensity: Math.max(0, Math.min(1, intensity)),
      };
    });

    return { pixels: heatmapPixels, minBuyCount, maxBuyCount };
  }, [pixels]);

  return {
    pixels: heatmapData.pixels,
    minBuyCount: heatmapData.minBuyCount,
    maxBuyCount: heatmapData.maxBuyCount,
  };
}

/**
 * Color gradient: Blue → Cyan → Green → Yellow → Red
 */
export function getHeatmapColor(intensity: number): HeatmapColor {
  const i = Math.max(0, Math.min(1, intensity));
  let r: number, g: number, b: number;

  if (i < 0.25) {
    const t = i / 0.25;
    r = 0; g = Math.round(255 * t); b = 255;
  } else if (i < 0.5) {
    const t = (i - 0.25) / 0.25;
    r = 0; g = 255; b = Math.round(255 * (1 - t));
  } else if (i < 0.75) {
    const t = (i - 0.5) / 0.25;
    r = Math.round(255 * t); g = 255; b = 0;
  } else {
    const t = (i - 0.75) / 0.25;
    r = 255; g = Math.round(255 * (1 - t)); b = 0;
  }

  return { r, g, b, a: 0.7 };
}

export function getHeatmapColorString(intensity: number): string {
  const color = getHeatmapColor(intensity);
  return `rgba(${color.r}, ${color.g}, ${color.b}, ${color.a})`;
}
