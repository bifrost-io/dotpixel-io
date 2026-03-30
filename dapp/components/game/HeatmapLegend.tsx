'use client';

import { getHeatmapColor } from '@/hooks/useHeatmap';

/**
 * Heatmap legend component
 *
 * Displays color gradient bar with activity labels
 * Blue (cold) → Red (hot)
 */
export function HeatmapLegend() {
  // Generate gradient stops for the legend bar
  const gradientStops = [];
  for (let i = 0; i <= 100; i += 10) {
    const intensity = i / 100;
    const color = getHeatmapColor(intensity);
    gradientStops.push(`rgba(${color.r}, ${color.g}, ${color.b}, 1) ${i}%`);
  }

  const gradientStyle = {
    background: `linear-gradient(to right, ${gradientStops.join(', ')})`,
  };

  return (
    <div className="bg-surface-light dark:bg-surface-dark border-2 border-black dark:border-gray-500 shadow-pixel p-3 pointer-events-auto">
      <div className="flex items-center gap-3">
        {/* Legend Title */}
        <div className="text-xs font-bold text-gray-700 dark:text-gray-300 whitespace-nowrap">
          Activity
        </div>

        {/* Gradient Bar */}
        <div className="flex flex-col gap-1">
          <div
            className="h-4 w-48 border-2 border-black dark:border-gray-600"
            style={gradientStyle}
          ></div>

          {/* Labels */}
          <div className="flex justify-between text-[10px] font-bold text-gray-600 dark:text-gray-400 px-1">
            <span>Low</span>
            <span>Medium</span>
            <span>High</span>
          </div>
        </div>
      </div>
    </div>
  );
}
