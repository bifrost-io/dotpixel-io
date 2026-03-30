'use client';

import { useRef, useEffect, useCallback, useState } from 'react';
import { useCanvasStore } from '@/store/useCanvasStore';
import type { Pixel } from '@/types';
import { BOARD_SIZE } from './GameCanvas';
const DESKTOP_SIZE = 200;
const MOBILE_SIZE = 120;
const VIEWPORT_STROKE = 'rgba(230, 0, 122, 0.8)';
const VIEWPORT_FILL = 'rgba(230, 0, 122, 0.15)';
const BG_COLOR = '#ffffff';

interface CanvasMinimapProps {
  pixels: Map<string, Pixel>;
}

export function CanvasMinimap({ pixels }: CanvasMinimapProps) {
  const liveCanvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const isDragging = useRef(false);
  const dragStarted = useRef(false);
  const rafPending = useRef(false);
  const targetOffset = useRef<{ x: number; y: number } | null>(null);

  // Store subscriptions
  const scale = useCanvasStore((s) => s.scale);
  const offset = useCanvasStore((s) => s.offset);
  const containerSize = useCanvasStore((s) => s.containerSize);
  const setOffset = useCanvasStore((s) => s.setOffset);

  // Responsive size
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    setIsMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const size = isMobile ? MOBILE_SIZE : DESKTOP_SIZE;
  const ratio = size / BOARD_SIZE;
  const drawViewportRef = useRef<(() => void) | null>(null);

  // Layer 1: Offscreen pixel cache — redraws only when pixels data changes
  // Uses ImageData + putImageData for batch performance
  useEffect(() => {
    const offscreen = document.createElement('canvas');
    offscreen.width = size;
    offscreen.height = size;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return;

    // Fill background
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, size, size);

    if (pixels.size > 0) {
      // Batch render via ImageData for performance
      const imageData = ctx.getImageData(0, 0, size, size);
      const data = imageData.data;

      pixels.forEach((pixel) => {
        const mx = Math.floor(pixel.x * ratio);
        const my = Math.floor(pixel.y * ratio);
        if (mx < 0 || mx >= size || my < 0 || my >= size) return;

        // Parse hex color
        const hex = pixel.color.replace('#', '');
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);

        // Write pixel (may cover multiple minimap pixels at higher ratios)
        const pxSize = Math.max(1, Math.ceil(ratio));
        for (let dy = 0; dy < pxSize && my + dy < size; dy++) {
          for (let dx = 0; dx < pxSize && mx + dx < size; dx++) {
            const idx = ((my + dy) * size + (mx + dx)) * 4;
            data[idx] = r;
            data[idx + 1] = g;
            data[idx + 2] = b;
            data[idx + 3] = 255;
          }
        }
      });

      ctx.putImageData(imageData, 0, 0);
    }

    offscreenRef.current = offscreen;
    // Trigger viewport redraw so the updated pixel layer is composited
    drawViewportRef.current?.();
  }, [pixels, size, ratio]);

  // Layer 2: Live canvas — viewport rect overlay (< 0.1ms per frame)
  const drawViewport = useCallback(() => {
    const canvas = liveCanvasRef.current;
    const offscreen = offscreenRef.current;
    if (!canvas || !offscreen) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    ctx.scale(dpr, dpr);

    // Draw cached pixel layer
    ctx.drawImage(offscreen, 0, 0, size, size);

    // Calculate viewport rect
    const vpX = (-offset.x / scale) * ratio;
    const vpY = (-offset.y / scale) * ratio;
    const vpW = (containerSize.width / scale) * ratio;
    const vpH = (containerSize.height / scale) * ratio;

    // Clamp
    const clampedX = Math.max(0, Math.min(vpX, size));
    const clampedY = Math.max(0, Math.min(vpY, size));
    const clampedW = Math.min(vpW, size - clampedX);
    const clampedH = Math.min(vpH, size - clampedY);

    // Draw viewport rectangle
    ctx.fillStyle = VIEWPORT_FILL;
    ctx.fillRect(clampedX, clampedY, clampedW, clampedH);
    ctx.strokeStyle = VIEWPORT_STROKE;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(clampedX, clampedY, clampedW, clampedH);

    // "All" badge
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '9px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('All', 4, 4);
  }, [scale, offset, containerSize, size, ratio]);
  drawViewportRef.current = drawViewport;

  useEffect(() => {
    drawViewport();
  }, [drawViewport]);

  // Helper: convert minimap click position to canvas offset
  const minimapToOffset = useCallback(
    (clientX: number, clientY: number) => {
      const rect = liveCanvasRef.current?.getBoundingClientRect();
      if (!rect) return null;
      const mx = clientX - rect.left;
      const my = clientY - rect.top;
      const gridX = mx / ratio;
      const gridY = my / ratio;
      // Center viewport on clicked grid position
      return {
        x: -(gridX * scale) + containerSize.width / 2,
        y: -(gridY * scale) + containerSize.height / 2,
      };
    },
    [ratio, scale, containerSize]
  );

  // Click navigation
  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (dragStarted.current) return; // was a drag, not a click
      const newOffset = minimapToOffset(e.clientX, e.clientY);
      if (newOffset) setOffset(newOffset);
    },
    [minimapToOffset, setOffset]
  );

  // Drag navigation with rAF throttle (R1 Performance: max 1 store write per frame)
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isDragging.current = true;
    dragStarted.current = false;

    const handleMouseMove = (moveE: MouseEvent) => {
      dragStarted.current = true;
      const newOffset = minimapToOffset(moveE.clientX, moveE.clientY);
      if (!newOffset) return;
      targetOffset.current = newOffset;

      if (!rafPending.current) {
        rafPending.current = true;
        requestAnimationFrame(() => {
          if (targetOffset.current) {
            setOffset(targetOffset.current);
          }
          rafPending.current = false;
        });
      }
    };

    const handleMouseUp = () => {
      isDragging.current = false;
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, [minimapToOffset, setOffset]);

  const hasPixels = pixels.size > 0;

  return (
    <div
      className="absolute bottom-4 right-4 flex flex-col items-end gap-1 group"
      style={{ zIndex: 20 }}
    >
      <button
        onClick={() => setCollapsed((v) => !v)}
        className={`px-2 py-0.5 border-2 border-black dark:border-white bg-surface-light dark:bg-surface-dark shadow-pixel text-[10px] font-bold uppercase tracking-wider hover:bg-gray-100 dark:hover:bg-gray-800 transition-all ${collapsed ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}
      >
        {collapsed ? "Map" : "Hide"}
      </button>
      {!collapsed && (
        <div className="border-2 border-black dark:border-white shadow-pixel bg-surface-light dark:bg-surface-dark overflow-hidden relative">
          <canvas
            ref={liveCanvasRef}
            onClick={handleClick}
            onMouseDown={handleMouseDown}
            className="block cursor-crosshair"
            style={{ width: size, height: size }}
          />
          {!hasPixels && (
            <div className="absolute inset-0 flex items-center justify-center text-[10px] text-gray-400 font-bold pointer-events-none">
              No pixels yet
            </div>
          )}
        </div>
      )}
    </div>
  );
}
