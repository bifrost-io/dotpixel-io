'use client';

import { useRef } from 'react';
import type { ToolType } from '@/types';

const COLORS = [
  '#EF4444',
  '#F97316',
  '#FACC15',
  '#22C55E',
  '#3B82F6',
  '#6366F1',
  '#A855F7',
  '#000000',
];

interface ToolBarProps {
  currentTool: ToolType;
  setTool: (tool: ToolType) => void;
  brushSize: number;
  setBrushSize: (size: number) => void;
  selectedColor: string;
  setSelectedColor: (color: string) => void;
  refImage: string | null;
  onRefImageUpload: (dataUrl: string) => void;
  onColorPickerOpen: () => void;
  onRefImageRemove?: () => void;
}

export function ToolBar({
  currentTool,
  setTool,
  brushSize,
  setBrushSize,
  selectedColor,
  setSelectedColor,
  refImage,
  onRefImageUpload,
  onColorPickerOpen,
  onRefImageRemove,
}: ToolBarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getToolClass = (tool: ToolType) => {
    const baseClass =
      'w-10 h-10 flex items-center justify-center border-2 transition-all ';
    if (currentTool === tool && tool !== 'REFERENCE') {
      return (
        baseClass +
        'bg-primary text-white border-black dark:border-white shadow-[2px_2px_0_0_rgba(0,0,0,1)] translate-y-[1px]'
      );
    }
    if (tool === 'REFERENCE' && refImage) {
      return (
        baseClass +
        'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 border-blue-400'
      );
    }
    return (
      baseClass +
      'bg-surface-light dark:bg-surface-dark text-gray-600 dark:text-gray-300 border-transparent hover:border-black dark:hover:border-white hover:bg-gray-200 dark:hover:bg-gray-700'
    );
  };

  const handleSizeChange = (change: number) => {
    const newSize = Math.max(1, Math.min(10, brushSize + change));
    setBrushSize(newSize);
  };

  const handleRefToolClick = () => {
    if (refImage) {
      onRefImageRemove?.();
    } else {
      fileInputRef.current?.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (typeof event.target?.result === 'string') {
          onRefImageUpload(event.target.result);
        }
      };
      reader.readAsDataURL(file);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept="image/*"
      />

      <div className="absolute bottom-6 left-[calc(50%-160px)] transform -translate-x-1/2 bg-surface-light dark:bg-surface-dark border-2 border-black dark:border-white p-2 shadow-pixel flex items-center gap-4 z-30">
        <div className="flex items-center gap-1 border-r-2 border-gray-300 dark:border-gray-600 pr-4">
          <button
            className={getToolClass('PAN')}
            title="Pan"
            onClick={() => setTool('PAN')}
          >
            <span className="material-icons text-lg">pan_tool</span>
          </button>
          <button
            className={getToolClass('BRUSH')}
            title="Brush"
            onClick={() => setTool('BRUSH')}
          >
            <span className="material-icons text-lg">brush</span>
          </button>
          <button
            className={getToolClass('ERASER')}
            title="Eraser"
            onClick={() => setTool('ERASER')}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/></svg>
          </button>
          <button
            className={getToolClass('EYEDROPPER')}
            title="Eyedropper"
            onClick={() => setTool('EYEDROPPER')}
          >
            <span className="material-icons text-lg">colorize</span>
          </button>
          <button
            className={getToolClass('REFERENCE')}
            title="Reference"
            onClick={handleRefToolClick}
          >
            <span className="material-icons text-lg">add_photo_alternate</span>
          </button>
        </div>

        <div className="flex items-center gap-2 border-r-2 border-gray-300 dark:border-gray-600 pr-4">
          <span className="text-xs font-bold uppercase text-gray-500">Size</span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => handleSizeChange(-1)}
              className="w-6 h-6 bg-surface-light border-2 border-black flex items-center justify-center"
            >
              <span className="font-bold">-</span>
            </button>
            <span className="text-xs font-bold font-numbers">{brushSize} px</span>
            <button
              onClick={() => handleSizeChange(1)}
              className="w-6 h-6 bg-surface-light border-2 border-black flex items-center justify-center"
            >
              <span className="font-bold">+</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div
            className="w-10 h-10 border-2 border-black relative cursor-pointer"
            style={{ backgroundColor: selectedColor }}
            onClick={onColorPickerOpen}
          />
          <div className="grid grid-cols-4 gap-1">
            {COLORS.map((color) => (
              <button
                key={color}
                className={`w-5 h-5 border ${
                  selectedColor === color ? 'border-black scale-110' : 'border-transparent'
                }`}
                style={{ backgroundColor: color }}
                onClick={() => setSelectedColor(color)}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
