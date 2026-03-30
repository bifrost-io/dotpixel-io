'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { useUserData } from '@/hooks/useUserData';
import { useWallet } from '@/hooks/useWallet';
import { useLeaderboard } from '@/hooks/useLeaderboard';
import { calculateUserRank } from '@/hooks/useUserRank';
import { copyToClipboard } from '@/lib/clipboard';
import { buildReferralLink } from '@/hooks/useReferral';
import { ClaimCard } from './ClaimCard';
import { Portal } from '@/components/Portal';
import { formatPAS, formatPASInt } from '@/lib/format';
import { useFomoRewardPool, useTotalBoughtAmountRound, useLastBuyer } from '@/hooks/useContract';
import type { GlobalGameState } from '@/types';

interface GameSidebarProps {
  gameState: GlobalGameState;
  pendingPixelCount: number;
  totalCost: bigint | undefined;
  isFeeLoading: boolean;
  isConfirmingPaint: boolean;
  isRoundEnded: boolean;
  isViewingHistory: boolean;
  effectiveRoundId: bigint;
  onConfirmPaint: () => void;
  onClearPending: () => void;
  totalPainters?: number;
}

export function GameSidebar({
  gameState,
  pendingPixelCount,
  totalCost,
  isFeeLoading,
  isConfirmingPaint,
  isRoundEnded,
  isViewingHistory,
  effectiveRoundId,
  onConfirmPaint,
  onClearPending,
  totalPainters = 0,
}: GameSidebarProps) {
  const { address, tokenSymbol } = useWallet();
  const { stats } = useUserData();

  // Historical round data: fetch round-specific stats when viewing history
  const roundIdForQuery = effectiveRoundId;
  const { data: histFomoPool } = useFomoRewardPool(isViewingHistory ? roundIdForQuery : undefined);
  const { data: histTotalBought } = useTotalBoughtAmountRound(isViewingHistory ? roundIdForQuery : undefined);
  const { data: histLastBuyer } = useLastBuyer(isViewingHistory ? roundIdForQuery : undefined);

  // Use historical data when viewing history, otherwise live gameState
  const displayFomoPool = isViewingHistory ? (histFomoPool ?? 0n) : gameState.fomoRewardPool;
  const displayTotalBought = isViewingHistory ? (histTotalBought ?? 0n) : gameState.totalBoughtAmount;
  const displayLastPainter = isViewingHistory ? (histLastBuyer ?? '0x0') : gameState.lastPainter;
  const [fomoAnimating, setFomoAnimating] = useState(false);
  const [contributorAnimating, setContributorAnimating] = useState(false);
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Single leaderboard request: top 100 for rank calculation, slice(0,8) for display
  const { entries: allEntries, fetching: leaderboardFetching, error: leaderboardError } = useLeaderboard({
    sortBy: 'points',
    pageSize: 100,
  });
  const leaderboardEntries = useMemo(() => allEntries.slice(0, 10), [allEntries]);
  const userRank = useMemo(() => calculateUserRank(address, allEntries), [address, allEntries]);

  const handleCopy = async (text: string, key: string) => {
    await copyToClipboard(text);
    setCopiedKey(key);
    clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedKey(null), 2000);
  };

  useEffect(() => {
    return () => clearTimeout(copyTimerRef.current);
  }, []);

  useEffect(() => {
    setFomoAnimating(true);
    const t = setTimeout(() => setFomoAnimating(false), 600);
    return () => clearTimeout(t);
  }, [gameState.fomoRewardPool]);

  useEffect(() => {
    setContributorAnimating(true);
    const t = setTimeout(() => setContributorAnimating(false), 600);
    return () => clearTimeout(t);
  }, [gameState.contributorRewardPool]);

  const formatTime = (totalSeconds: number) => {
    if (totalSeconds < 0) return '--:--:--';
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const shortAddr = (addr: string) => {
    if (!addr || addr === '0x0') return '--';
    const lower = addr.toLowerCase();
    return `${lower.slice(0, 6)}...${lower.slice(-4)}`;
  };

  return (
    <>
      <aside className="w-80 bg-surface-light dark:bg-surface-dark border-l-4 border-black dark:border-gray-700 flex flex-col z-20 shadow-[-10px_0_20px_rgba(0,0,0,0.1)] overflow-hidden shrink-0">
        {/* FOMO Reward Pool Header */}
        <div className="px-4 py-3 border-b-4 border-black dark:border-gray-700 bg-[#E6007A] relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-[#E6007A] to-[#be0065] z-0"></div>
          <div className="absolute inset-0 bg-[radial-gradient(rgba(0,0,0,0.2)_1px,transparent_1px)] bg-[length:4px_4px] opacity-100 pointer-events-none z-0"></div>
          <div className="relative z-10 flex flex-col items-center text-center">
            <div className="w-full flex flex-col items-center mb-2">
              <h3 className="text-white font-bold text-xs tracking-[0.2em] mb-1 uppercase drop-shadow-md flex items-center gap-2">
                <span className="material-icons text-yellow-300 text-sm">emoji_events</span> FOMO Prize Pool
              </h3>
              <div
                className={`flex items-baseline gap-2 drop-shadow-[2px_2px_0_rgba(0,0,0,0.2)] transition-all duration-300 ${
                  fomoAnimating ? 'scale-110' : ''
                }`}
              >
                <span
                  className={`text-3xl font-bold font-numbers tracking-tight transition-colors duration-300 ${
                    fomoAnimating ? 'text-yellow-300' : 'text-white'
                  }`}
                >
                  {formatPASInt(displayFomoPool)}
                </span>
                <span className="text-lg font-bold text-white">{tokenSymbol}</span>
              </div>
              {!isViewingHistory && !gameState.isFomoActive && (
                <div className="text-[9px] font-bold text-white/70 bg-black/20 px-2 py-0.5 mt-1 border border-white/10">
                  FOMO not active ({displayTotalBought.toString()}/{gameState.fomoPixelThreshold.toString()} pixels)
                </div>
              )}
            </div>
            <div className="w-full h-[1px] bg-white/30 mb-2"></div>
            <div className="flex items-center gap-1.5 mb-1.5 group/tooltip relative">
              <h3 className="text-white/80 font-bold text-[9px] tracking-[0.2em] uppercase">
                {isViewingHistory ? 'Round Status' : gameState.isFomoActive ? 'Round Ends In' : 'Distribution Countdown'}
              </h3>
              <span className="material-icons text-white/50 text-xs cursor-help">info</span>
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 bg-black text-white text-[10px] rounded whitespace-nowrap opacity-0 group-hover/tooltip:opacity-100 transition-opacity pointer-events-none z-20">
                The last pixel painter will receive the entire Prize Pool.
              </div>
            </div>
            <div className={`border-2 border-white p-2 mb-2 shadow-[2px_2px_0px_0px_rgba(0,0,0,0.4)] w-full backdrop-blur-sm transition-transform hover:scale-[1.01] ${isRoundEnded ? 'bg-black/40' : 'bg-black/20'}`}>
              {isRoundEnded ? (
                <div className="text-xl font-bold tracking-wider text-yellow-300 drop-shadow-[0_0_8px_rgba(255,255,0,0.6)] leading-none uppercase animate-pulse">
                  ROUND ENDED
                </div>
              ) : (
                <div className="text-2xl font-bold font-numbers tracking-tight text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.6)] tabular-nums leading-none">
                  {formatTime(gameState.roundTimeLeft)}
                </div>
              )}
            </div>
            <p className="text-[9px] text-white font-medium tracking-wide drop-shadow-sm">
              Last pixel painted by{' '}
              <span className="font-bold text-yellow-300 bg-black/20 px-1 border border-white/20 font-mono">
                {shortAddr(displayLastPainter)}
              </span>
            </p>
          </div>
        </div>

        {/* Invite Link */}
        <div className="p-4 border-b-4 border-black dark:border-gray-700 bg-background-light dark:bg-background-dark/30">
          <h3 className="text-sm font-bold mb-2 flex items-center gap-2 uppercase tracking-tighter">
            <span className="material-icons text-base">group_add</span> Invite Friends
          </h3>
          <div className="flex gap-2">
            <input
              className="w-full bg-surface-light dark:bg-surface-dark border-2 border-gray-400 dark:border-gray-600 text-xs p-2 focus:border-primary focus:ring-0 font-sans"
              readOnly
              type="text"
              value={address ? buildReferralLink(address) : 'Connect wallet first'}
            />
            <button
              onClick={() => {
                if (address) handleCopy(buildReferralLink(address), 'referral');
              }}
              className={`border-2 border-black dark:border-white p-2 transition-colors ${
                copiedKey === 'referral'
                  ? 'bg-green-200 dark:bg-green-800'
                  : 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600'
              }`}
            >
              <span className="material-icons text-sm">
                {copiedKey === 'referral' ? 'check' : 'content_copy'}
              </span>
            </button>
          </div>
        </div>

        {/* Claimable Balance - temporarily hidden */}
        {/* <ClaimCard tokenSymbol={tokenSymbol} compact /> */}

        {/* Leaderboard */}
        <div className="flex-1 flex flex-col min-h-0">
          <div className="px-4 py-3 bg-surface-light dark:bg-surface-dark z-10">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold flex items-center gap-2 uppercase tracking-tighter">
                <span className="material-icons text-yellow-500">emoji_events</span> Leaderboard
              </h3>
              {totalPainters > 0 && (
                <span className="flex items-center gap-1 text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  <span className="material-icons text-xs">group</span>
                  <span className="font-numbers">{totalPainters}</span> Painters
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 p-2 border-2 border-dashed border-gray-300 dark:border-gray-700 bg-gray-50/50 dark:bg-black/20">
              <div className="flex flex-col">
                <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">
                  Snapshot In:
                </span>
                <span className="text-sm font-bold text-primary tabular-nums font-numbers">
                  {formatTime(gameState.snapshotTimeLeft)}
                </span>
              </div>
              <div className="flex flex-col border-l-2 border-gray-200 dark:border-gray-800 pl-3">
                <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">
                  Contributor Pool:
                </span>
                <span
                  className={`text-sm font-bold text-primary tabular-nums font-numbers transition-all duration-300 ${
                    contributorAnimating ? 'scale-110 text-green-500 origin-left' : ''
                  }`}
                >
                  {formatPASInt(gameState.contributorRewardPool)} {tokenSymbol}
                </span>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-2">
            {leaderboardFetching && leaderboardEntries.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-gray-400">
                <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full mb-2"></div>
                <span className="text-xs">Loading...</span>
              </div>
            ) : leaderboardError && leaderboardEntries.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-gray-400">
                <span className="material-icons text-2xl mb-1">error_outline</span>
                <span className="text-xs">Failed to load</span>
              </div>
            ) : leaderboardEntries.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-gray-400">
                <span className="material-icons text-2xl mb-1">emoji_events</span>
                <span className="text-xs">No players yet</span>
              </div>
            ) : (
              <ul className="space-y-4 text-sm">
                <li className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 pb-1">Top 10</li>
                {leaderboardEntries.map((entry) => {
                  const isCurrentUser = address && entry.address.toLowerCase() === address.toLowerCase();
                  const isCopied = copiedKey === entry.address;
                  return (
                    <li
                      key={entry.address}
                      className={`flex items-center justify-between ${
                        isCurrentUser ? 'bg-primary/10 -mx-2 px-2 py-1 rounded' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`${
                            entry.rank === 1
                              ? 'text-yellow-500'
                              : entry.rank === 2
                                ? 'text-gray-400'
                                : entry.rank === 3
                                  ? 'text-orange-700'
                                  : 'text-gray-400'
                          } font-bold w-4 font-numbers`}
                        >
                          {entry.rank}.
                        </span>
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={() => handleCopy(entry.address, entry.address)}
                          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleCopy(entry.address, entry.address); } }}
                          aria-label={`Copy address ${entry.address}`}
                          className={`group/addr cursor-pointer transition-colors inline-flex items-center gap-0.5 relative ${
                            isCopied
                              ? 'text-green-500 font-bold'
                              : isCurrentUser
                                ? 'text-primary hover:text-primary-hover'
                                : 'text-gray-800 dark:text-gray-200 hover:text-primary'
                          }`}
                        >
                          <span className="font-display text-sm font-medium truncate max-w-[6.5rem]">
                            {isCopied ? 'Copied!' : shortAddr(entry.address)}
                          </span>
                          {!isCopied && (
                            <span className="material-icons !text-[13px] !leading-none opacity-0 group-hover/addr:opacity-100 transition-opacity shrink-0">
                              content_copy
                            </span>
                          )}
                          {!isCopied && (
                            <span className="absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-black text-white text-[10px] rounded whitespace-nowrap opacity-0 group-hover/addr:opacity-100 transition-opacity pointer-events-none z-20">
                              Click to copy
                            </span>
                          )}
                        </span>
                        {isCurrentUser && (
                          <span className="text-[9px] bg-primary text-white px-1.5 py-0.5 font-bold leading-none">
                            YOU
                          </span>
                        )}
                      </div>
                      <span className="font-bold text-gray-500 dark:text-gray-400 font-numbers text-xs">
                        {Number(entry.points).toLocaleString()}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Your Rank */}
          <div className="mt-auto px-4 py-3 bg-gray-100 dark:bg-black/40 border-t-2 border-black dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-primary/20 flex items-center justify-center border border-primary">
                  <span className="text-xs font-bold text-primary font-numbers">
                    {!address ? '--' : userRank ? userRank.rank : '100+'}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase font-bold text-gray-500 leading-none">Your Rank</span>
                  <span className="font-bold text-sm text-gray-900 dark:text-gray-100">
                    {address ? shortAddr(address) : 'Not connected'}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <span className="block text-[10px] uppercase font-bold text-gray-500 leading-none">Points</span>
                <span className="font-bold text-primary font-numbers">
                  {stats.totalPoints.toString()}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Action */}
        {!isViewingHistory && (
        <div className="bg-background-light dark:bg-background-dark p-4 sticky bottom-0 border-t-4 border-primary shadow-[0_-4px_10px_rgba(0,0,0,0.1)]">
          <div className="flex justify-between items-center mb-2">
            <span className="font-bold text-sm">Selected Pixels</span>
            <div className="flex items-center gap-2">
              <span className="bg-primary text-white text-xs px-2 py-0.5 rounded-none font-bold font-numbers">
                {pendingPixelCount}
              </span>
              {pendingPixelCount > 0 && (
                <button
                  onClick={() => setIsClearConfirmOpen(true)}
                  className="w-5 h-5 flex items-center justify-center bg-gray-200 dark:bg-gray-700 hover:bg-red-500 text-gray-500 hover:text-white border border-gray-400 dark:border-gray-600 hover:border-black transition-colors rounded-sm shadow-sm"
                  title="Clear all pending pixels"
                >
                  <span className="material-icons text-[12px]">delete</span>
                </button>
              )}
            </div>
          </div>
          <div className="flex justify-between items-end mb-4">
            <span className="text-xs text-gray-500 font-bold uppercase tracking-tight">Total Cost</span>
            <span className="font-bold text-lg text-primary font-numbers">
              {isFeeLoading ? (
                <span className="animate-pulse">calculating...</span>
              ) : totalCost !== undefined ? (
                `${formatPAS(totalCost)} ${tokenSymbol}`
              ) : pendingPixelCount > 0 ? (
                <span className="text-gray-400">— {tokenSymbol}</span>
              ) : (
                `0.00 ${tokenSymbol}`
              )}
            </span>
          </div>
          <button
            onClick={onConfirmPaint}
            disabled={pendingPixelCount === 0 || isConfirmingPaint || isFeeLoading || isRoundEnded}
            className={`w-full py-3 border-2 border-black dark:border-white shadow-pixel active:shadow-none font-bold uppercase tracking-wide flex items-center justify-center gap-2 transition-all
              ${
                pendingPixelCount > 0 || isConfirmingPaint
                  ? 'bg-primary hover:bg-primary-hover text-white cursor-pointer active:translate-y-1'
                  : 'bg-gray-300 dark:bg-gray-700 text-gray-500 cursor-not-allowed'
              }
            `}
          >
            {isRoundEnded ? (
              <>
                <span className="material-icons text-sm">block</span>
                Round Ended
              </>
            ) : isFeeLoading ? (
              <>
                <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></span>
                Calculating Fee...
              </>
            ) : isConfirmingPaint ? (
              <>
                <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></span>
                PROCESSING...
              </>
            ) : !stats.isRegistered && address ? (
              <>
                Register First
                <span className="material-icons text-sm">person_add</span>
              </>
            ) : (
              <>
                Confirm Paint
                <span className="material-icons text-sm">brush</span>
              </>
            )}
          </button>

          {/* Registration Notice */}
          {!stats.isRegistered && address && pendingPixelCount > 0 && (
            <div className="mt-2 p-2 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-400 dark:border-yellow-600 rounded text-xs text-yellow-800 dark:text-yellow-200">
              <span className="material-icons text-sm align-middle mr-1">info</span>
              First time? Click to register (free), then you can paint!
            </div>
          )}
        </div>
        )}
      </aside>

      {/* Clear Confirmation Modal */}
      {isClearConfirmOpen && (
        <Portal>
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-surface-light dark:bg-surface-dark border-4 border-black w-[300px] shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] relative flex flex-col">
            <div className="bg-red-500 px-4 py-2 font-display font-bold text-sm uppercase tracking-widest flex justify-between items-center border-b-4 border-black text-white">
              <span>Clear Canvas?</span>
              <button onClick={() => setIsClearConfirmOpen(false)} className="hover:text-black">
                <span className="material-icons font-bold text-sm">close</span>
              </button>
            </div>
            <div className="p-4 text-center">
              <p className="text-sm font-bold mb-4 text-gray-700 dark:text-gray-200">
                Are you sure you want to clear {pendingPixelCount} unconfirmed pixels?
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setIsClearConfirmOpen(false)}
                  className="flex-1 py-2 border-2 border-black dark:border-white font-bold text-xs uppercase hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    onClearPending();
                    setIsClearConfirmOpen(false);
                  }}
                  className="flex-1 py-2 bg-red-500 hover:bg-red-600 text-white border-2 border-black dark:border-white font-bold text-xs uppercase shadow-pixel active:translate-y-[2px] active:shadow-none transition-all"
                >
                  Clear All
                </button>
              </div>
            </div>
          </div>
        </div>
        </Portal>
      )}
    </>
  );
}
