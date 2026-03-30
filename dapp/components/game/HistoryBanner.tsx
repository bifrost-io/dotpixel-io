'use client';

interface HistoryBannerProps {
  roundId: bigint;
  onReturnToLive: () => void;
}

export function HistoryBanner({ roundId, onReturnToLive }: HistoryBannerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="absolute top-4 left-4 right-24 z-[25] flex items-center justify-between gap-3 px-4 py-2 bg-amber-500/90 dark:bg-amber-600/90 backdrop-blur-sm border-2 border-black dark:border-white shadow-pixel text-black"
    >
      <div className="flex items-center gap-2">
        <span className="material-icons text-sm">history</span>
        <span className="font-bold text-xs uppercase tracking-wide">
          Viewing Round <span className="font-numbers">#{roundId.toString()}</span> (ended)
        </span>
      </div>
      <button
        onClick={onReturnToLive}
        className="flex items-center gap-1 px-3 py-1 bg-white dark:bg-gray-900 border-2 border-black dark:border-white font-bold text-xs uppercase hover:bg-gray-100 dark:hover:bg-gray-800 active:translate-y-[1px] transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6007A]"
      >
        Return to Live Round
        <span className="material-icons text-sm">arrow_forward</span>
      </button>
    </div>
  );
}
