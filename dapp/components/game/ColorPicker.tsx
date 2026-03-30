'use client';

import { useRef, useState, useCallback, useEffect } from 'react';

interface ColorPickerProps {
  selectedColor: string;
  setSelectedColor: (color: string) => void;
  onClose: () => void;
}

const hsvToHex = (h: number, s: number, v: number) => {
  let r = 0, g = 0, b = 0;
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  switch (i % 6) {
    case 0: r = v; g = t; b = p; break;
    case 1: r = q; g = v; b = p; break;
    case 2: r = p; g = v; b = t; break;
    case 3: r = p; g = q; b = v; break;
    case 4: r = t; g = p; b = v; break;
    case 5: r = v; g = p; b = q; break;
  }
  const toHex = (x: number) => Math.round(x * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
};

const hexToHsv = (hex: string): [number, number, number] => {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  const s = max === 0 ? 0 : d / max;
  return [h, s, max];
};

export function ColorPicker({ selectedColor, setSelectedColor, onClose }: ColorPickerProps) {
  const svPanelRef = useRef<HTMLDivElement>(null);
  const hueBarRef = useRef<HTMLDivElement>(null);

  // Initialize from selected color
  const [hsv, setHsv] = useState<[number, number, number]>(() => hexToHsv(selectedColor));
  const [isDraggingSV, setIsDraggingSV] = useState(false);
  const [isDraggingHue, setIsDraggingHue] = useState(false);
  const [hexInput, setHexInput] = useState(selectedColor);

  const [hue, sat, val] = hsv;

  // Sync hex input when color changes externally
  useEffect(() => {
    setHexInput(selectedColor);
  }, [selectedColor]);

  const updateColor = useCallback((h: number, s: number, v: number) => {
    setHsv([h, s, v]);
    const hex = hsvToHex(h, s, v);
    setSelectedColor(hex);
    setHexInput(hex);
  }, [setSelectedColor]);

  // SV panel interaction
  const handleSVInteraction = useCallback((e: React.MouseEvent | MouseEvent) => {
    if (!svPanelRef.current) return;
    const rect = svPanelRef.current.getBoundingClientRect();
    const s = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const v = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / rect.height));
    updateColor(hue, s, v);
  }, [hue, updateColor]);

  // Hue bar interaction
  const handleHueInteraction = useCallback((e: React.MouseEvent | MouseEvent) => {
    if (!hueBarRef.current) return;
    const rect = hueBarRef.current.getBoundingClientRect();
    const h = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    updateColor(h, sat, val);
  }, [sat, val, updateColor]);

  // Global mouse events for dragging
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDraggingSV) handleSVInteraction(e);
      if (isDraggingHue) handleHueInteraction(e);
    };
    const handleMouseUp = () => {
      setIsDraggingSV(false);
      setIsDraggingHue(false);
    };
    if (isDraggingSV || isDraggingHue) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDraggingSV, isDraggingHue, handleSVInteraction, handleHueInteraction]);

  // Handle hex input
  const handleHexChange = (value: string) => {
    setHexInput(value);
    if (/^#[0-9A-Fa-f]{6}$/.test(value)) {
      const [h, s, v] = hexToHsv(value);
      setHsv([h, s, v]);
      setSelectedColor(value.toUpperCase());
    }
  };

  // Pure hue color for SV panel background
  const pureHueColor = hsvToHex(hue, 1, 1);

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center pb-32 pointer-events-none">
    <div className="pointer-events-auto bg-surface-light dark:bg-surface-dark border-4 border-black dark:border-white shadow-[8px_8px_0_0_rgba(0,0,0,0.5)] w-[300px] flex flex-col">
      <div className="flex items-center justify-between bg-black dark:bg-gray-800 text-white px-2 py-1 select-none">
        <span className="text-xs font-bold uppercase tracking-widest">Color Picker</span>
        <button className="hover:text-primary" onClick={onClose}>
          <span className="material-icons text-sm">close</span>
        </button>
      </div>
      <div className="p-3">
        {/* SV Panel: X=Saturation, Y=Value (brightness) */}
        <div
          ref={svPanelRef}
          className="w-full h-40 border-2 border-black dark:border-white mb-2 relative cursor-crosshair overflow-hidden"
          style={{ backgroundColor: pureHueColor }}
          onMouseDown={(e) => { setIsDraggingSV(true); handleSVInteraction(e); }}
        >
          {/* White gradient (left to right = low to high saturation) */}
          <div className="absolute inset-0 bg-gradient-to-r from-white to-transparent pointer-events-none" />
          {/* Black gradient (top to bottom = high to low value) */}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black pointer-events-none" />
          {/* Cursor */}
          <div
            className="absolute w-3 h-3 border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,1)] transform -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            style={{ left: `${sat * 100}%`, top: `${(1 - val) * 100}%` }}
          />
        </div>

        {/* Hue Bar */}
        <div
          ref={hueBarRef}
          className="w-full h-4 border-2 border-black dark:border-white mb-3 relative cursor-crosshair"
          style={{ background: 'linear-gradient(to right, #FF0000, #FFFF00, #00FF00, #00FFFF, #0000FF, #FF00FF, #FF0000)' }}
          onMouseDown={(e) => { setIsDraggingHue(true); handleHueInteraction(e); }}
        >
          {/* Hue cursor */}
          <div
            className="absolute top-[-2px] bottom-[-2px] w-2 border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,1)] transform -translate-x-1/2 pointer-events-none"
            style={{ left: `${hue * 100}%` }}
          />
        </div>

        {/* Color preview + hex input */}
        <div className="flex items-center gap-2 mb-3">
          <div
            className="w-10 h-10 border-2 border-black shrink-0"
            style={{ backgroundColor: selectedColor }}
          />
          <input
            type="text"
            value={hexInput}
            onChange={(e) => handleHexChange(e.target.value)}
            maxLength={7}
            className="flex-1 font-mono text-sm font-bold bg-white dark:bg-gray-800 border-2 border-black dark:border-gray-600 px-2 py-1.5 focus:border-primary focus:outline-none uppercase"
            placeholder="#000000"
          />
        </div>

        <button
          onClick={onClose}
          className="w-full py-2 bg-primary hover:bg-primary-hover text-white font-bold border-2 border-black dark:border-white shadow-[2px_2px_0_0_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-none transition-all uppercase tracking-widest text-sm"
        >
          Select Color
        </button>
      </div>
    </div>
    </div>
  );
}
