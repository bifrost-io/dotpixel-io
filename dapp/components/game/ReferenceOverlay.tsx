'use client';

import { useState, useEffect, useRef } from 'react';
import { useCanvasStore } from '@/store';

interface ReferenceOverlayProps {
  refImage: string;
  /** Position in canvas grid coordinates */
  refPos: { x: number; y: number };
  setRefPos: (pos: { x: number; y: number }) => void;
  /** Size in canvas grid units */
  refSize: { w: number; h: number };
  setRefSize: (size: { w: number; h: number }) => void;
  refOpacity: number;
  setRefOpacity: (opacity: number) => void;
  onClose: () => void;
}

export function ReferenceOverlay({
  refImage,
  refPos,
  setRefPos,
  refSize,
  setRefSize,
  refOpacity,
  setRefOpacity,
  onClose,
}: ReferenceOverlayProps) {
  const [isDraggingRef, setIsDraggingRef] = useState(false);
  const [isResizingRef, setIsResizingRef] = useState(false);
  const [refDragStart, setRefDragStart] = useState({ x: 0, y: 0, scale: 1 });
  const [refStartDims, setRefStartDims] = useState({ x: 0, y: 0, w: 0, h: 0 });

  const scale = useCanvasStore((s) => s.scale);
  const offsetX = useCanvasStore((s) => s.offset.x);
  const offsetY = useCanvasStore((s) => s.offset.y);

  const scaleRef = useRef(scale);
  useEffect(() => { scaleRef.current = scale; }, [scale]);

  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (isDraggingRef) {
        const s = refDragStart.scale;
        const dx = (e.clientX - refDragStart.x) / s;
        const dy = (e.clientY - refDragStart.y) / s;
        setRefPos({
          x: refStartDims.x + dx,
          y: refStartDims.y + dy,
        });
      } else if (isResizingRef) {
        const s = refDragStart.scale;
        const dx = (e.clientX - refDragStart.x) / s;
        const dy = (e.clientY - refDragStart.y) / s;
        setRefSize({
          w: Math.max(5, refStartDims.w + dx),
          h: Math.max(5, refStartDims.h + dy),
        });
      }
    };

    const handleGlobalMouseUp = () => {
      setIsDraggingRef(false);
      setIsResizingRef(false);
    };

    if (isDraggingRef || isResizingRef) {
      window.addEventListener('mousemove', handleGlobalMouseMove);
      window.addEventListener('mouseup', handleGlobalMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleGlobalMouseMove);
      window.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [isDraggingRef, isResizingRef, refDragStart, refStartDims, setRefPos, setRefSize]);

  const beginInteraction = (e: React.MouseEvent, mode: 'drag' | 'resize') => {
    e.preventDefault();
    e.stopPropagation();
    if (mode === 'drag') setIsDraggingRef(true);
    else setIsResizingRef(true);
    setRefDragStart({ x: e.clientX, y: e.clientY, scale: scaleRef.current });
    setRefStartDims({ x: refPos.x, y: refPos.y, w: refSize.w, h: refSize.h });
  };

  const screenX = refPos.x * scale + offsetX;
  const screenY = refPos.y * scale + offsetY;
  const screenW = refSize.w * scale;
  const screenH = refSize.h * scale;

  return (
    <div
      className="absolute z-10 flex flex-col group/ref pointer-events-none"
      style={{
        transform: `translate(${screenX}px, ${screenY}px)`,
        width: screenW,
        height: screenH,
        top: 0,
        left: 0,
      }}
    >
      <div
        className="h-8 bg-black/80 backdrop-blur-sm flex items-center justify-between px-2 cursor-move opacity-0 group-hover/ref:opacity-100 transition-opacity pointer-events-auto"
        onMouseDown={(e) => beginInteraction(e, 'drag')}
      >
        <div className="flex items-center gap-2 flex-1">
          <span className="material-icons text-white text-xs">drag_indicator</span>
          <input
            type="range"
            min="0.1"
            max="1"
            step="0.05"
            value={refOpacity}
            onChange={(e) => setRefOpacity(parseFloat(e.target.value))}
            className="w-20 h-1 bg-gray-500 rounded-lg appearance-none cursor-pointer"
            onMouseDown={(e) => e.stopPropagation()}
          />
        </div>
        <button
          onClick={onClose}
          onMouseDown={(e) => e.stopPropagation()}
          className="text-white hover:text-red-400"
        >
          <span className="material-icons text-sm">close</span>
        </button>
      </div>
      <div className="flex-1 min-h-0 relative border-2 border-black/20 group-hover/ref:border-black/50 overflow-hidden pointer-events-none">
        <img
          src={refImage}
          alt="Reference"
          className="w-full h-full object-contain pointer-events-none select-none"
          style={{ opacity: refOpacity }}
        />
      </div>
      <div
        className="absolute bottom-0 right-0 w-6 h-6 bg-black/50 cursor-nwse-resize opacity-0 group-hover/ref:opacity-100 transition-opacity flex items-center justify-center pointer-events-auto"
        onMouseDown={(e) => beginInteraction(e, 'resize')}
      >
        <span className="material-icons text-white text-[10px] transform rotate-90">navigation</span>
      </div>
    </div>
  );
}
