'use client';

import { useRef, useEffect, useCallback } from 'react';
import { useCanvasStore } from '@/store/useCanvasStore';
import { BOARD_SIZE } from './GameCanvas';

const RULER_H_HEIGHT = 24;
const RULER_V_WIDTH = 30;
const RULER_BG = '#f8f9fa';
const RULER_TEXT = '#6B7280'; // WCAG AA 4.5:1 on #f8f9fa
const RULER_LINE = '#d1d5db';
const RULER_HIGHLIGHT = '#E6007A';

interface CanvasRulerProps {
  axis: 'horizontal' | 'vertical';
}

/**
 * Get adaptive tick step based on current scale level.
 * 4-tier density: <8 every 100, 8-20 every 50, 20-40 every 10, >40 every 5
 */
function getTickStep(scale: number): { major: number; minor: number } {
  if (scale < 8) return { major: 100, minor: 50 };
  if (scale < 20) return { major: 50, minor: 10 };
  if (scale < 40) return { major: 10, minor: 5 };
  return { major: 5, minor: 1 };
}

export function CanvasRuler({ axis }: CanvasRulerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Subscribe to store reactively
  const scale = useCanvasStore((s) => s.scale);
  const offset = useCanvasStore((s) => s.offset);
  const hoveredCoords = useCanvasStore((s) => s.hoveredCoords);
  const containerSize = useCanvasStore((s) => s.containerSize);

  const isH = axis === 'horizontal';

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const cssW = isH ? containerSize.width : RULER_V_WIDTH;
    const cssH = isH ? RULER_H_HEIGHT : containerSize.height;

    if (cssW <= 0 || cssH <= 0) return;

    canvas.width = cssW * dpr;
    canvas.height = cssH * dpr;
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = RULER_BG;
    ctx.fillRect(0, 0, cssW, cssH);

    // Tick calculation
    const { major, minor } = getTickStep(scale);
    const off = isH ? offset.x : offset.y;
    const length = isH ? cssW : cssH;

    const startGrid = Math.floor(-off / scale);
    const endGrid = Math.ceil((length - off) / scale);
    const alignedStart = Math.floor(startGrid / minor) * minor;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = '10px -apple-system, BlinkMacSystemFont, sans-serif';

    for (let g = alignedStart; g <= endGrid; g += minor) {
      if (g < 0 || g >= BOARD_SIZE) continue;
      const pos = g * scale + off;
      const isMajor = g % major === 0;

      ctx.strokeStyle = isMajor ? RULER_TEXT : RULER_LINE;
      ctx.lineWidth = isMajor ? 1 : 0.5;

      ctx.beginPath();
      if (isH) {
        const tickH = isMajor ? RULER_H_HEIGHT * 0.6 : RULER_H_HEIGHT * 0.3;
        ctx.moveTo(pos, RULER_H_HEIGHT);
        ctx.lineTo(pos, RULER_H_HEIGHT - tickH);
      } else {
        const tickW = isMajor ? RULER_V_WIDTH * 0.6 : RULER_V_WIDTH * 0.3;
        ctx.moveTo(RULER_V_WIDTH, pos);
        ctx.lineTo(RULER_V_WIDTH - tickW, pos);
      }
      ctx.stroke();

      if (isMajor) {
        ctx.fillStyle = RULER_TEXT;
        if (isH) {
          ctx.fillText(g.toString(), pos, 2);
        } else {
          ctx.save();
          ctx.translate(2, pos);
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.font = '9px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.fillText(g.toString(), 0, 0);
          ctx.restore();
        }
      }
    }

    // Hovered coordinate highlight
    if (hoveredCoords) {
      const coord = isH ? hoveredCoords.x : hoveredCoords.y;
      const pos = coord * scale + off;

      ctx.fillStyle = RULER_HIGHLIGHT;
      if (isH) {
        ctx.fillRect(pos - 0.5, 0, 1, RULER_H_HEIGHT);
      } else {
        ctx.fillRect(0, pos - 0.5, RULER_V_WIDTH, 1);
      }
    }
  }, [isH, scale, offset, hoveredCoords, containerSize]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      className="block"
      style={{
        width: isH ? '100%' : RULER_V_WIDTH,
        height: isH ? RULER_H_HEIGHT : '100%',
      }}
    />
  );
}
