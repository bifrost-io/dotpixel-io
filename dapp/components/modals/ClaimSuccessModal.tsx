'use client';

import { useChainId } from 'wagmi';
import { useModalStore } from '@/store';
import { getBlockExplorerUrl } from '@/lib/chains';

export function ClaimSuccessModal() {
  const { closeModal } = useModalStore();
  const chainId = useChainId();
  const explorerUrl = getBlockExplorerUrl(chainId);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-surface-light dark:bg-surface-dark border-4 border-black w-[450px] max-w-[95%] shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] relative flex flex-col animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-primary px-4 py-3 font-display font-bold text-lg uppercase tracking-widest flex justify-between items-center border-b-4 border-black">
          <span className="text-white drop-shadow-md">CLAIM SUCCESSFUL</span>
          <button
            onClick={() => closeModal('claimSuccess')}
            className="bg-white text-black w-8 h-8 flex items-center justify-center border-2 border-black shadow-[2px_2px_0_0_rgba(0,0,0,0.5)] hover:bg-gray-100 active:translate-y-[2px] active:shadow-none transition-all group"
          >
            <span className="font-bold text-lg font-sans group-hover:scale-110 transition-transform">X</span>
          </button>
        </div>

        <div className="p-8 bg-white dark:bg-surface-dark flex flex-col items-center text-center pixel-grid-bg">
          {/* Trophy Icon */}
          <div className="mb-6 relative">
            <svg
              width="80"
              height="80"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="drop-shadow-md"
            >
              <path
                d="M5 2H19V4H21V9H19V11H17V12H15V14H16V16H18V18H6V16H8V14H9V12H7V11H5V9H3V4H5V2ZM5 4V9H7V4H5ZM17 4V9H19V4H17ZM9 4V10H15V4H9Z"
                fill="#FACC15"
              />
              <path d="M7 11H9V12H7V11ZM15 11H17V12H15V11Z" fill="#EAB308" />
              <path d="M10 5H12V7H10V5Z" fill="#FEF08A" />
            </svg>
            <div className="absolute inset-0 bg-yellow-400 blur-xl opacity-20 animate-pulse"></div>
          </div>

          <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-6">
            Your rewards have been sent to your wallet
          </p>

          {/* Summary Box */}
          <div className="w-full bg-gray-50 dark:bg-gray-800 border-4 border-black dark:border-white p-5 mb-6 shadow-[4px_4px_0_0_rgba(0,0,0,0.1)]">
            <div className="text-center">
              <span className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-1 block">
                Reward Claimed
              </span>
              <span className="text-2xl font-bold text-primary font-numbers tracking-tight">
                Check your wallet for details
              </span>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="w-full flex gap-4">
            <a
              href={explorerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 py-3 bg-white dark:bg-transparent text-black dark:text-white font-bold border-4 border-black dark:border-white shadow-[4px_4px_0_0_rgba(0,0,0,1)] hover:bg-gray-50 dark:hover:bg-white/10 active:translate-y-[2px] active:shadow-none transition-all text-xs uppercase tracking-widest flex items-center justify-center gap-2"
            >
              <span className="material-icons text-sm">open_in_new</span> Explorer
            </a>
            <button
              onClick={() => closeModal('claimSuccess')}
              className="flex-1 py-3 bg-primary text-white font-bold border-4 border-black dark:border-white shadow-[4px_4px_0_0_rgba(0,0,0,1)] hover:bg-primary-hover active:translate-y-[2px] active:shadow-none transition-all text-xs uppercase tracking-widest flex items-center justify-center gap-2"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
