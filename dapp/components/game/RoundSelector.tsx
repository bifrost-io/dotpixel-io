'use client';

import { useRef, useEffect, useCallback, useMemo } from 'react';

interface RoundSelectorProps {
  currentRoundId: bigint;
  selectedRoundId: bigint;
  isViewingHistory: boolean;
  isCurrentRoundEnded: boolean;
  roundList: bigint[];
  onSelectRound: (roundId: bigint | null) => void;
  isHistoryOpen: boolean;
  onToggleHistory: () => void;
  paintersPerRound?: Record<string, number>;
}

export function RoundSelector({
  currentRoundId,
  selectedRoundId,
  isViewingHistory,
  isCurrentRoundEnded,
  roundList,
  onSelectRound,
  isHistoryOpen,
  onToggleHistory,
  paintersPerRound = {},
}: RoundSelectorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Click-outside-to-close
  useEffect(() => {
    if (!isHistoryOpen) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onToggleHistory();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [isHistoryOpen, onToggleHistory]);

  // Keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!isHistoryOpen) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
          e.preventDefault();
          onToggleHistory();
        }
        return;
      }

      const items = listRef.current?.querySelectorAll('[role="option"]');
      if (!items || items.length === 0) return;
      const focused = listRef.current?.querySelector('[data-focused="true"]') as HTMLElement | null;
      const focusedIndex = focused ? Array.from(items).indexOf(focused) : -1;

      switch (e.key) {
        case 'Escape':
          e.preventDefault();
          onToggleHistory();
          break;
        case 'ArrowDown': {
          e.preventDefault();
          const next = focusedIndex < items.length - 1 ? focusedIndex + 1 : 0;
          (items[next] as HTMLElement).focus();
          break;
        }
        case 'ArrowUp': {
          e.preventDefault();
          const prev = focusedIndex > 0 ? focusedIndex - 1 : items.length - 1;
          (items[prev] as HTMLElement).focus();
          break;
        }
        case 'Enter':
        case ' ':
          e.preventDefault();
          if (focused) focused.click();
          break;
        case 'Tab':
          onToggleHistory();
          break;
      }
    },
    [isHistoryOpen, onToggleHistory]
  );

  const isRoundEnded = (round: bigint) => {
    if (round === currentRoundId) return isCurrentRoundEnded;
    return round < currentRoundId;
  };

  const isSelected = (round: bigint) => round === selectedRoundId;

  const sortedRounds = useMemo(() => [...roundList].reverse(), [roundList]);

  return (
    <div ref={containerRef} className="absolute top-4 right-4 z-30" onKeyDown={handleKeyDown}>
      <button
        onClick={onToggleHistory}
        aria-haspopup="listbox"
        aria-expanded={isHistoryOpen}
        aria-label={`Round ${selectedRoundId}, ${isViewingHistory ? 'viewing history' : 'live'}`}
        className="flex items-center gap-2 px-3 py-2 bg-surface-light dark:bg-surface-dark border-2 border-black dark:border-white shadow-pixel hover:shadow-pixel-hover active:translate-y-[2px] active:shadow-none transition-all font-bold text-xs uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6007A]"
      >
        {isViewingHistory ? (
          <span className="relative flex h-2 w-2">
            <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
          </span>
        ) : isCurrentRoundEnded ? (
          <span className="relative flex h-2 w-2">
            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
          </span>
        ) : (
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
          </span>
        )}
        Round <span className="font-numbers ml-1">#{selectedRoundId.toString()}</span>
        {paintersPerRound[selectedRoundId.toString()] !== undefined && (
          <span className="flex items-center gap-0.5 text-gray-500 dark:text-gray-400 font-numbers">
            <span className="material-icons text-[10px]">person</span>
            {paintersPerRound[selectedRoundId.toString()]}
          </span>
        )}
        <span className="material-icons text-sm">{isHistoryOpen ? 'expand_less' : 'expand_more'}</span>
      </button>

      {isHistoryOpen && (
        <div
          ref={listRef}
          role="listbox"
          aria-label="Round history"
          className="absolute top-12 right-0 w-72 bg-[#fdfdfd] dark:bg-[#1E293B] border-4 border-black dark:border-white shadow-[6px_6px_0px_0px_rgba(0,0,0,0.5)] z-40 flex flex-col origin-top-right"
        >
          <div className="bg-gray-100 dark:bg-gray-800 px-3 py-2 border-b-4 border-black dark:border-white flex justify-between items-center">
            <span className="font-bold text-xs uppercase tracking-widest font-display text-gray-500 dark:text-gray-300">
              History
            </span>
            <span className="material-icons text-sm opacity-50">history</span>
          </div>
          <div className="max-h-[300px] overflow-y-auto p-3 space-y-2">
            {sortedRounds.map((round) => {
              const ended = isRoundEnded(round);
              const selected = isSelected(round);
              const isCurrent = round === currentRoundId;

              return (
                <button
                  key={round.toString()}
                  role="option"
                  aria-selected={selected}
                  tabIndex={-1}
                  data-focused={selected ? 'true' : undefined}
                  onClick={() => {
                    onSelectRound(isCurrent ? null : round);
                    onToggleHistory();
                  }}
                  className={`w-full flex items-center gap-3 p-2 border-2 transition-all text-left relative
                    focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#E6007A]
                    ${selected
                      ? 'border-[#E6007A] bg-[#FFF0F7] dark:bg-[#E6007A]/10 shadow-[2px_2px_0px_0px_#E6007A]'
                      : 'border-gray-300 dark:border-gray-600 hover:border-[#E6007A] hover:bg-[#FFF0F7]/50 dark:hover:bg-[#E6007A]/5 cursor-pointer'
                    }`}
                >
                  {selected && (
                    <div className="absolute -top-2 -right-2 bg-[#E6007A] text-white border-2 border-black text-[9px] font-bold px-1.5 py-0.5 z-10">
                      NOW
                    </div>
                  )}
                  <div className="w-10 h-10 border-2 border-black dark:border-white bg-white relative shrink-0 grid grid-cols-2">
                    <div className="bg-[#E6007A]"></div>
                    <div className="bg-purple-500"></div>
                    <div className="bg-blue-500"></div>
                    <div className="bg-green-500"></div>
                  </div>
                  <div className="flex flex-col flex-1 min-w-0">
                    <span className="font-bold text-sm text-black dark:text-white">
                      Round <span className="font-numbers">#{round.toString()}</span>
                    </span>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className={`text-[9px] font-bold text-white px-1.5 py-0.5 border border-black dark:border-white leading-none shadow-sm ${
                        !ended ? 'bg-green-500' : 'bg-gray-500'
                      }`}>
                        {!ended ? 'LIVE' : 'ENDED'}
                      </span>
                      {paintersPerRound[round.toString()] !== undefined && (
                        <span className="flex items-center gap-0.5 text-[9px] font-bold text-gray-500 dark:text-gray-400">
                          <span className="material-icons text-[10px]">person</span>
                          <span className="font-numbers">{paintersPerRound[round.toString()]}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
