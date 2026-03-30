'use client';

import { useState } from 'react';
import type { PixelViewMode } from '@/types';

interface ZoomControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onCenterView: () => void;
  pixelViewMode: PixelViewMode;
  setPixelViewMode: (mode: PixelViewMode) => void;
}

export function ZoomControls({
  onZoomIn,
  onZoomOut,
  onCenterView,
  pixelViewMode,
  setPixelViewMode,
}: ZoomControlsProps) {
  const [isViewMenuOpen, setIsViewMenuOpen] = useState(false);

  const getViewModeIcon = (mode: PixelViewMode) => {
    switch (mode) {
      case 'ALL':
        return 'grid_view';
      case 'MINE':
        return 'person';
      case 'HEATMAP':
        return 'local_fire_department';
    }
  };

  return (
    <div className="absolute bottom-28 left-4 flex flex-col gap-2">
      <button
        onClick={onZoomIn}
        className="w-10 h-10 bg-surface-light border-2 border-black flex items-center justify-center shadow-pixel"
      >
        <span className="material-icons">add</span>
      </button>
      <button
        onClick={onZoomOut}
        className="w-10 h-10 bg-surface-light border-2 border-black flex items-center justify-center shadow-pixel"
      >
        <span className="material-icons">remove</span>
      </button>
      <button
        onClick={onCenterView}
        className="w-10 h-10 bg-surface-light border-2 border-black flex items-center justify-center shadow-pixel"
      >
        <span className="material-icons">center_focus_strong</span>
      </button>

      <div className="relative">
        {isViewMenuOpen && (
          <div className="absolute bottom-full left-0 mb-2 w-48 bg-surface-light dark:bg-surface-dark border-2 border-black dark:border-white shadow-[4px_4px_0_0_rgba(0,0,0,0.5)] flex flex-col animate-in slide-in-from-bottom-2 fade-in duration-200 z-50">
            <button
              onClick={() => {
                setPixelViewMode('ALL');
                setIsViewMenuOpen(false);
              }}
              className={`text-left px-4 py-3 flex items-center gap-3 border-b border-gray-200 ${
                pixelViewMode === 'ALL' ? 'text-primary font-bold' : ''
              }`}
            >
              <span className="material-icons text-sm">grid_view</span> All Pixels
            </button>
            <button
              onClick={() => {
                setPixelViewMode('MINE');
                setIsViewMenuOpen(false);
              }}
              className={`text-left px-4 py-3 flex items-center gap-3 border-b border-gray-200 ${
                pixelViewMode === 'MINE' ? 'text-primary font-bold' : ''
              }`}
            >
              <span className="material-icons text-sm">person</span> My Pixels
            </button>
            <button
              onClick={() => {
                setPixelViewMode('HEATMAP');
                setIsViewMenuOpen(false);
              }}
              className={`text-left px-4 py-3 flex items-center gap-3 ${
                pixelViewMode === 'HEATMAP' ? 'text-primary font-bold' : ''
              }`}
            >
              <span className="material-icons text-sm">local_fire_department</span> Heatmap
            </button>
          </div>
        )}
        <button
          onClick={() => setIsViewMenuOpen(!isViewMenuOpen)}
          className="w-10 h-10 border-2 border-black bg-surface-light flex items-center justify-center shadow-pixel"
        >
          <span className="material-icons text-lg">{getViewModeIcon(pixelViewMode)}</span>
        </button>
      </div>
    </div>
  );
}
