'use client';

import { useWallet } from '@/hooks/useWallet';
import type { Pixel } from '@/types';

interface PixelInfoPopupProps {
  pixel: Pixel;
  position: { x: number; y: number };
  onClose: () => void;
}

export function PixelInfoPopup({ pixel, position, onClose }: PixelInfoPopupProps) {
  const { tokenSymbol } = useWallet();
  return (
    <div
      className="absolute z-40 transition-transform duration-75 ease-out pointer-events-none"
      style={{
        left: position.x,
        top: position.y,
        transform: 'translate(-50%, -100%) translateY(-14px)',
      }}
    >
      <div className="bg-white border-4 border-black w-64 shadow-[8px_8px_0_0_rgba(0,0,0,1)] relative font-display text-left pointer-events-auto">
        <div className="absolute -bottom-[10px] left-1/2 -translate-x-1/2 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[10px] border-t-black"></div>
        <div className="absolute -bottom-[4px] left-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px] border-t-white"></div>
        <button
          className="absolute top-2 right-2 hover:bg-gray-100 p-1 group"
          onClick={onClose}
        >
          <span className="material-icons text-sm text-black group-hover:text-primary transition-colors">
            close
          </span>
        </button>
        <div className="p-5 flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-[9px] font-bold text-gray-500 uppercase tracking-widest mb-1">
                Coordinates:
              </div>
              <div className="text-sm font-bold text-black leading-none font-numbers tracking-tight">
                ({pixel.x}, {pixel.y})
              </div>
            </div>
            <div>
              <div className="text-[9px] font-bold text-gray-500 uppercase tracking-widest mb-1">
                Color:
              </div>
              <div className="flex items-center gap-2">
                <div
                  className="w-4 h-4 border-2 border-black"
                  style={{ backgroundColor: pixel.color }}
                ></div>
                <div className="text-xs font-bold text-black leading-none font-numbers tracking-tight uppercase">
                  {pixel.color}
                </div>
              </div>
            </div>
          </div>
          <div>
            <div className="text-[9px] font-bold text-gray-500 uppercase tracking-widest mb-1">
              Current Owner:
            </div>
            <div className="text-sm font-bold text-primary leading-none font-mono tracking-tight" title={pixel.owner || undefined}>
              {pixel.owner ? `${pixel.owner.toLowerCase().slice(0, 6)}...${pixel.owner.toLowerCase().slice(-4)}` : 'None'}
            </div>
          </div>
          {pixel.price !== undefined && (
            <div>
              <div className="text-[9px] font-bold text-gray-500 uppercase tracking-widest mb-1">
                Last Price:
              </div>
              <div className="text-xs font-bold text-black leading-none font-numbers">
                {(Number(pixel.price) / 1e18).toFixed(4)} {tokenSymbol}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
