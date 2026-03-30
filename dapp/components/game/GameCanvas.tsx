'use client';

import {
  useRef,
  useEffect,
  useState,
  useCallback,
} from 'react';
import { useAccount } from 'wagmi';
import { useCanvasStore, loadSavedViewport } from '@/store/useCanvasStore';
import type { Pixel, ToolType, PixelViewMode } from '@/types';
import { type HeatmapPixel, getHeatmapColorString } from '@/hooks/useHeatmap';
import { contractColorToHex } from '@/lib/contracts';

interface GameCanvasProps {
  pixels: Map<string, Pixel>;
  onPaint: (coords: { x: number; y: number }[]) => void;
  selectedColor: string;
  onPixelSelect: (pixel: Pixel | null) => void;
  currentTool: ToolType;
  brushSize: number;
  selectedPixel: Pixel | null;
  onPixelPositionChange: (pos: { x: number; y: number } | null) => void;
  pixelViewMode: PixelViewMode;
  heatmapPixels?: HeatmapPixel[];
  isRoundEnded?: boolean;
  onEyedrop?: (color: string) => void;
  /** Reference image data URL for eyedropper color picking */
  refImageSrc?: string | null;
  /** Reference image position in grid coordinates */
  refPos?: { x: number; y: number };
  /** Reference image size in grid units */
  refSize?: { w: number; h: number };
}

export const BOARD_SIZE = 1000;

function GameCanvasInner({
  pixels,
  onPaint,
  selectedColor,
  onPixelSelect,
  currentTool,
  brushSize,
  selectedPixel,
  onPixelPositionChange,
  pixelViewMode,
  heatmapPixels = [],
  isRoundEnded = false,
  onEyedrop,
  refImageSrc,
  refPos: refPosForPick,
  refSize: refSizeForPick,
}: GameCanvasProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const { address: connectedAddress } = useAccount();
    const myAddr = connectedAddress?.toLowerCase();

    // View state from zustand store
    const scale = useCanvasStore((s) => s.scale);
    const offset = useCanvasStore((s) => s.offset);
    const setScale = useCanvasStore((s) => s.setScale);
    const setOffset = useCanvasStore((s) => s.setOffset);
    const setContainerSize = useCanvasStore((s) => s.setContainerSize);
    const setHoveredCoords = useCanvasStore((s) => s.setHoveredCoords);
    const scaleRef = useRef(scale);
    useEffect(() => { scaleRef.current = scale; }, [scale]);

    const [isPanning, setIsPanning] = useState(false);
    const [isPainting, setIsPainting] = useState(false);
    const [lastMouse, setLastMouse] = useState({ x: 0, y: 0 });
    const [lastPaintedGrid, setLastPaintedGrid] = useState<{ x: number; y: number } | null>(null);
    const hoveredCoords = useCanvasStore((s) => s.hoveredCoords);
    const highlightRef = useRef<{ x: number; y: number } | null>(null);
    const highlightStartTime = useRef<number | null>(null);
    const highlightRafId = useRef<number | null>(null);
    const drawRef = useRef<() => void>(() => {});

    // PAN click vs drag detection (R1/R2 Review: useRef, not useState)
    const panStartPos = useRef<{ x: number; y: number } | null>(null);
    const panStartTime = useRef<number>(0);

    // Offscreen canvas + context for sampling reference image colors
    const refCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const refCtxRef = useRef<CanvasRenderingContext2D | null>(null);
    const loadedRefSrc = useRef<string | null>(null);

    useEffect(() => {
      if (!refImageSrc) {
        refCanvasRef.current = null;
        refCtxRef.current = null;
        loadedRefSrc.current = null;
        return;
      }
      if (loadedRefSrc.current === refImageSrc) return;
      let cancelled = false;
      const img = new Image();
      img.onload = () => {
        if (cancelled) return;
        const c = document.createElement('canvas');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          refCanvasRef.current = c;
          refCtxRef.current = ctx;
          loadedRefSrc.current = refImageSrc;
        }
      };
      img.onerror = () => {
        if (cancelled) return;
        refCanvasRef.current = null;
        refCtxRef.current = null;
        loadedRefSrc.current = null;
      };
      img.src = refImageSrc;
      return () => { cancelled = true; };
    }, [refImageSrc]);

    // Use refs for refPos/refSize so pickFromRef is stable
    const refPosRef = useRef(refPosForPick);
    const refSizeRef = useRef(refSizeForPick);
    useEffect(() => { refPosRef.current = refPosForPick; }, [refPosForPick]);
    useEffect(() => { refSizeRef.current = refSizeForPick; }, [refSizeForPick]);

    const pickFromRef = useCallback((gridX: number, gridY: number): string | null => {
      const ctx = refCtxRef.current;
      const rc = refCanvasRef.current;
      const pos = refPosRef.current;
      const size = refSizeRef.current;
      if (!ctx || !rc || !pos || !size) return null;
      const rx = gridX - pos.x;
      const ry = gridY - pos.y;
      if (rx < 0 || rx >= size.w || ry < 0 || ry >= size.h) return null;
      // Map to image pixel coords (object-contain layout)
      const imgW = rc.width;
      const imgH = rc.height;
      const refAspect = imgW / imgH;
      const boxAspect = size.w / size.h;
      let drawW: number, drawH: number, drawOffX: number, drawOffY: number;
      if (refAspect > boxAspect) {
        drawW = size.w;
        drawH = size.w / refAspect;
        drawOffX = 0;
        drawOffY = (size.h - drawH) / 2;
      } else {
        drawW = size.h * refAspect;
        drawH = size.h;
        drawOffX = (size.w - drawW) / 2;
        drawOffY = 0;
      }
      const localX = rx - drawOffX;
      const localY = ry - drawOffY;
      if (localX < 0 || localX >= drawW || localY < 0 || localY >= drawH) return null;
      const imgX = Math.floor((localX / drawW) * imgW);
      const imgY = Math.floor((localY / drawH) * imgH);
      const [r, g, b, a] = ctx.getImageData(imgX, imgY, 1, 1).data;
      if (a < 10) return null;
      return contractColorToHex({ r, g, b });
    }, []);

    // Device-adaptive thresholds (R1 UX Critical: touch 12px/400ms, mouse 5px/250ms)
    const isCoarsePointer = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
    const PAN_CLICK_DISTANCE = isCoarsePointer ? 12 : 5;
    const PAN_CLICK_TIME = isCoarsePointer ? 400 : 250;

    // getFitToScreenState and fitToScreen are now store actions (centerView)


    // zoomIn/zoomOut/centerView/focusOnPixel are now store actions (useCanvasStore)

    useEffect(() => {
      if (selectedPixel) {
        const screenX = selectedPixel.x * scale + offset.x + scale / 2;
        const screenY = selectedPixel.y * scale + offset.y;
        onPixelPositionChange({ x: screenX, y: screenY });
      } else {
        onPixelPositionChange(null);
      }
    }, [selectedPixel, offset, scale, onPixelPositionChange]);

    const draw = useCallback(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const width = canvas.width;
      const height = canvas.height;

      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(0, 0, width, height);

      const boardScreenX = offset.x;
      const boardScreenY = offset.y;
      const boardScreenWidth = BOARD_SIZE * scale;
      const boardScreenHeight = BOARD_SIZE * scale;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(boardScreenX, boardScreenY, boardScreenWidth, boardScreenHeight);

      if (scale > 4) {
        ctx.beginPath();
        ctx.strokeStyle = '#e5e7eb';
        ctx.lineWidth = 1;

        const startCol = Math.max(0, Math.floor(-offset.x / scale));
        const endCol = Math.min(BOARD_SIZE, Math.ceil((width - offset.x) / scale));
        const startRow = Math.max(0, Math.floor(-offset.y / scale));
        const endRow = Math.min(BOARD_SIZE, Math.ceil((height - offset.y) / scale));

        for (let c = startCol; c <= endCol; c++) {
          const x = Math.floor(c * scale + offset.x) + 0.5;
          ctx.moveTo(x, Math.max(0, boardScreenY));
          ctx.lineTo(x, Math.min(height, boardScreenY + boardScreenHeight));
        }
        for (let r = startRow; r <= endRow; r++) {
          const y = Math.floor(r * scale + offset.y) + 0.5;
          ctx.moveTo(Math.max(0, boardScreenX), y);
          ctx.lineTo(Math.min(width, boardScreenX + boardScreenWidth), y);
        }
        ctx.stroke();
      }

      // Create heatmap lookup for faster access
      const heatmapLookup = new Map<string, number>();
      if (pixelViewMode === 'HEATMAP' && heatmapPixels.length > 0) {
        heatmapPixels.forEach((hp) => {
          const key = `${hp.x},${hp.y}`;
          heatmapLookup.set(key, hp.intensity);
        });
      }

      pixels.forEach((pixel) => {
        if (pixelViewMode === 'MINE' && (!myAddr || pixel.owner?.toLowerCase() !== myAddr)) return;
        if (pixel.x < 0 || pixel.x >= BOARD_SIZE || pixel.y < 0 || pixel.y >= BOARD_SIZE) return;

        const px = pixel.x * scale + offset.x;
        const py = pixel.y * scale + offset.y;

        if (px + scale > 0 && px < width && py + scale > 0 && py < height) {
          let fillStyle = pixel.color;

          if (pixelViewMode === 'HEATMAP') {
            // Heatmap mode: use buyCount-based heat from GraphQL
            const key = `${pixel.x},${pixel.y}`;
            const intensity = heatmapLookup.get(key);
            if (intensity !== undefined) {
              fillStyle = getHeatmapColorString(intensity);
            } else {
              // Pixel not in heatmap data (buyCount = 0 or not yet indexed)
              fillStyle = getHeatmapColorString(0); // Blue (cold)
            }
          }

          ctx.fillStyle = fillStyle;
          ctx.fillRect(px, py, scale, scale);
        }
      });

      if (selectedPixel) {
        const sx = selectedPixel.x * scale + offset.x;
        const sy = selectedPixel.y * scale + offset.y;

        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = Math.max(2, scale * 0.1);
        ctx.strokeRect(sx, sy, scale, scale);
        ctx.shadowColor = '#EF4444';
        ctx.shadowBlur = 10;
        ctx.strokeRect(sx, sy, scale, scale);
        ctx.shadowBlur = 0;
      }

      // 高亮聚焦像素 — 脉冲边框动画 (ref-driven, no React state churn)
      if (highlightRef.current) {
        const hx = highlightRef.current.x * scale + offset.x;
        const hy = highlightRef.current.y * scale + offset.y;
        const elapsed = highlightStartTime.current ? Date.now() - highlightStartTime.current : 0;
        const pulse = 0.3 + 0.7 * Math.abs(Math.sin((elapsed / 300) * Math.PI));
        const lineW = Math.max(3, scale * 0.15);

        ctx.save();
        ctx.strokeStyle = `rgba(0, 220, 255, ${pulse})`;
        ctx.lineWidth = lineW;
        ctx.shadowColor = `rgba(0, 220, 255, ${pulse * 0.8})`;
        ctx.shadowBlur = 12;
        ctx.strokeRect(hx - lineW / 2, hy - lineW / 2, scale + lineW, scale + lineW);
        ctx.restore();
      }

      if (hoveredCoords && !selectedPixel && (currentTool === 'BRUSH' || currentTool === 'ERASER')) {
        const brushOffset = Math.floor(brushSize / 2);
        const startX = hoveredCoords.x - brushOffset;
        const startY = hoveredCoords.y - brushOffset;

        const sx = startX * scale + offset.x;
        const sy = startY * scale + offset.y;
        const sSize = brushSize * scale;

        ctx.strokeStyle = currentTool === 'ERASER' ? '#000000' : selectedColor;
        ctx.lineWidth = Math.max(1, scale * 0.1);
        ctx.strokeRect(sx, sy, sSize, sSize);

        ctx.fillStyle = currentTool === 'ERASER' ? 'rgba(255,255,255,0.3)' : selectedColor + '40';
        ctx.fillRect(sx, sy, sSize, sSize);
      }

      ctx.strokeStyle = '#000000';
      ctx.lineWidth = Math.max(1, 2);
      ctx.strokeRect(boardScreenX, boardScreenY, boardScreenWidth, boardScreenHeight);

    }, [
      pixels,
      offset,
      scale,
      selectedPixel,
      hoveredCoords,
      brushSize,
      selectedColor,
      currentTool,
      pixelViewMode,
      heatmapPixels,
      myAddr,
    ]);

    // Keep drawRef in sync so rAF animation can call latest draw
    drawRef.current = draw;

    useEffect(() => {
      draw();
    }, [draw]);

    // Cleanup highlight animation on unmount
    useEffect(() => {
      return () => {
        if (highlightRafId.current !== null) {
          cancelAnimationFrame(highlightRafId.current);
        }
      };
    }, []);

    // Initialize view: restore from localStorage or use fit-to-screen
    useEffect(() => {
      if (containerRef.current && canvasRef.current) {
        const { width, height } = containerRef.current.getBoundingClientRect();
        canvasRef.current.width = width;
        canvasRef.current.height = height;
        setContainerSize({ width, height });

        const saved = loadSavedViewport();
        if (saved) {
          setScale(saved.scale);
          setOffset(saved.offset);
        } else {
          // Dynamic default scale based on container width (R1 UX Critical)
          // Target: ~80 grid columns visible. min=4, max=50
          const dynamicScale = Math.min(Math.max(Math.floor(width / 80), 4), 50);
          // Center on board center (500, 500)
          setScale(dynamicScale);
          setOffset({
            x: width / 2 - 500 * dynamicScale,
            y: height / 2 - 500 * dynamicScale,
          });
        }
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Sync canvas buffer size + containerSize on resize via ResizeObserver
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry || !canvasRef.current) return;
        const { width, height } = entry.contentRect;
        canvasRef.current.width = width;
        canvasRef.current.height = height;
        setContainerSize({ width, height });
      });

      ro.observe(container);
      return () => ro.disconnect();
    }, [setContainerSize]);

    const getGridFromMouse = (clientX: number, clientY: number) => {
      if (!canvasRef.current) return null;
      const rect = canvasRef.current.getBoundingClientRect();
      const mouseX = clientX - rect.left;
      const mouseY = clientY - rect.top;
      const gridX = Math.floor((mouseX - offset.x) / scale);
      const gridY = Math.floor((mouseY - offset.y) / scale);
      return { gridX, gridY, mouseX, mouseY };
    };

    const getAffectedPixels = (cx: number, cy: number) => {
      const pixelsToPaint: { x: number; y: number }[] = [];
      const brushOffset = Math.floor(brushSize / 2);
      const startX = cx - brushOffset;
      const startY = cy - brushOffset;

      for (let i = 0; i < brushSize; i++) {
        for (let j = 0; j < brushSize; j++) {
          const tx = startX + i;
          const ty = startY + j;
          if (tx >= 0 && tx < BOARD_SIZE && ty >= 0 && ty < BOARD_SIZE) {
            pixelsToPaint.push({ x: tx, y: ty });
          }
        }
      }
      return pixelsToPaint;
    };

    const handleMouseDown = (e: React.MouseEvent) => {
      if (e.button === 1 || e.shiftKey || currentTool === 'PAN') {
        setIsPanning(true);
        setLastMouse({ x: e.clientX, y: e.clientY });
        // Record start for click vs drag detection
        panStartPos.current = { x: e.clientX, y: e.clientY };
        panStartTime.current = Date.now();
        return;
      }

      if (e.button === 0) {
        const coords = getGridFromMouse(e.clientX, e.clientY);
        if (!coords) return;
        const { gridX, gridY } = coords;

        if (
          gridX < -brushSize ||
          gridX >= BOARD_SIZE + brushSize ||
          gridY < -brushSize ||
          gridY >= BOARD_SIZE + brushSize
        )
          return;

        if (currentTool === 'EYEDROPPER' && onEyedrop && pixelViewMode === 'ALL') {
          const color = pickFromRef(gridX, gridY)
            ?? pixels.get(`${gridX},${gridY}`)?.color;
          if (color) onEyedrop(color);
          return;
        }

        if ((currentTool === 'BRUSH' || currentTool === 'ERASER') && pixelViewMode === 'ALL' && !isRoundEnded) {
          setIsPainting(true);
          const affected = getAffectedPixels(gridX, gridY);
          if (affected.length > 0) {
            onPaint(affected);
          }
          setLastPaintedGrid({ x: gridX, y: gridY });
          onPixelSelect(null);
        }
      }
    };

    const handleMouseMove = (e: React.MouseEvent) => {
      const coords = getGridFromMouse(e.clientX, e.clientY);
      if (coords) {
        const cur = useCanvasStore.getState().hoveredCoords;
        if (!cur || cur.x !== coords.gridX || cur.y !== coords.gridY) {
          setHoveredCoords({ x: coords.gridX, y: coords.gridY });
        }
      }

      if (isPanning) {
        const dx = e.clientX - lastMouse.x;
        const dy = e.clientY - lastMouse.y;
        setOffset((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
        setLastMouse({ x: e.clientX, y: e.clientY });
        return;
      }

      if (isPainting && (currentTool === 'BRUSH' || currentTool === 'ERASER') && coords) {
        const { gridX, gridY } = coords;
        if (!lastPaintedGrid || lastPaintedGrid.x !== gridX || lastPaintedGrid.y !== gridY) {
          const affected = getAffectedPixels(gridX, gridY);
          if (affected.length > 0) {
            onPaint(affected);
          }
          setLastPaintedGrid({ x: gridX, y: gridY });
        }
      }
    };

    const handleMouseUp = (e: React.MouseEvent) => {
      if (isPanning && panStartPos.current && currentTool === 'PAN') {
        const dx = e.clientX - panStartPos.current.x;
        const dy = e.clientY - panStartPos.current.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const elapsed = Date.now() - panStartTime.current;
        if (distance < PAN_CLICK_DISTANCE && elapsed < PAN_CLICK_TIME) {
          const coords = getGridFromMouse(e.clientX, e.clientY);
          if (coords && coords.gridX >= 0 && coords.gridX < BOARD_SIZE && coords.gridY >= 0 && coords.gridY < BOARD_SIZE) {
            const key = `${coords.gridX},${coords.gridY}`;
            const existingPixel = pixels.get(key);
            if (existingPixel) {
              onPixelSelect(existingPixel);
            } else {
              onPixelSelect({
                x: coords.gridX,
                y: coords.gridY,
                color: '#FFFFFF',
                owner: 'None',
              });
            }
          } else {
            // Clicked outside board bounds — close pixel info popup
            onPixelSelect(null);
          }
        }
        panStartPos.current = null;
      }
      setIsPanning(false);
      setIsPainting(false);
      setLastPaintedGrid(null);
    };

    const handleMouseLeave = () => {
      setIsPanning(false);
      setIsPainting(false);
      setHoveredCoords(null);
      setLastPaintedGrid(null);
    };

    // Register wheel handler as non-passive so preventDefault() works
    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const handleWheel = (e: WheelEvent) => {
        e.preventDefault();
        const zoomIntensity = 0.1;
        const newScale = e.deltaY < 0 ? scaleRef.current * (1 + zoomIntensity) : scaleRef.current * (1 - zoomIntensity);

        if (newScale < 0.1 || newScale > 200) return;

        const rect = canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        const scaleRatio = newScale / scaleRef.current;

        setOffset((prev) => ({
          x: mouseX - (mouseX - prev.x) * scaleRatio,
          y: mouseY - (mouseY - prev.y) * scaleRatio,
        }));

        setScale(newScale);
      };

      canvas.addEventListener('wheel', handleWheel, { passive: false });
      return () => canvas.removeEventListener('wheel', handleWheel);
    }, []);

    return (
      <div
        ref={containerRef}
        className={`flex-1 relative bg-[#E2E8F0] overflow-hidden h-full w-full ${
          currentTool === 'PAN' || isPanning ? 'cursor-grab active:cursor-grabbing' : currentTool === 'EYEDROPPER' ? 'cursor-cell' : 'cursor-crosshair'
        }`}
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="DOTPixel Canvas - 1000x1000 pixel grid"
          tabIndex={0}
          className="block w-full h-full"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
        />

        <div className="absolute top-4 left-4 flex flex-col gap-2 pointer-events-none select-none">
          <div className="bg-surface-light dark:bg-surface-dark border-2 border-black dark:border-gray-500 px-2 py-1 text-xs shadow-pixel font-bold font-numbers tracking-tight min-w-[100px] text-center text-gray-900 dark:text-gray-100">
            {hoveredCoords ? `X: ${hoveredCoords.x}, Y: ${hoveredCoords.y}` : 'Out of Bounds'}
          </div>

          {/* Heatmap: Show purchase count on hover */}
          {pixelViewMode === 'HEATMAP' && hoveredCoords && (() => {
            const heatmapPixel = heatmapPixels.find(
              (hp) => hp.x === hoveredCoords.x && hp.y === hoveredCoords.y
            );
            if (heatmapPixel) {
              return (
                <div className="bg-yellow-100 dark:bg-yellow-900 border-2 border-yellow-500 dark:border-yellow-600 px-2 py-1 text-xs shadow-pixel font-bold font-numbers tracking-tight min-w-[100px] text-center text-yellow-900 dark:text-yellow-100">
                  Purchased {heatmapPixel.buyCount} {heatmapPixel.buyCount === 1 ? 'time' : 'times'}
                </div>
              );
            }
            return null;
          })()}
        </div>
      </div>
    );
}

export default function GameCanvas(props: GameCanvasProps) {
  return <GameCanvasInner {...props} />;
}
