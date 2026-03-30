'use client';

import { useState } from 'react';
import { useModalStore } from '@/store';
import { useWallet } from '@/hooks/useWallet';

export function WalletDetailsModal() {
  const { address, formattedBalance, disconnect, tokenSymbol } = useWallet();
  const { closeModal } = useModalStore();
  const [copied, setCopied] = useState(false);

  const handleDisconnect = () => {
    disconnect();
    closeModal('walletDetails');
  };

  const handleCopy = async () => {
    if (address) {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Format address: 0x1234...5678
  const displayAddress = address
    ? `${address.toLowerCase().slice(0, 6)}...${address.toLowerCase().slice(-4)}`
    : '...';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-sm bg-white dark:bg-surface-dark border-4 border-black dark:border-white shadow-[8px_8px_0_0_rgba(0,0,0,1)] dark:shadow-[8px_8px_0_0_rgba(255,255,255,0.2)] relative flex flex-col">
        <div className="bg-gray-100 dark:bg-gray-800 p-4 border-b-4 border-black dark:border-white flex justify-between items-center">
          <h2 className="font-display font-bold text-lg uppercase tracking-widest text-gray-700 dark:text-gray-200">Account</h2>
          <button
            onClick={() => closeModal('walletDetails')}
            className="w-8 h-8 bg-white border-2 border-black flex items-center justify-center hover:bg-gray-200 shadow-[2px_2px_0_0_rgba(0,0,0,1)] active:translate-y-[2px] active:shadow-none transition-all"
          >
            <span className="material-icons text-black font-bold text-lg">close</span>
          </button>
        </div>
        <div className="p-6 flex flex-col items-center gap-6">
          {/* Avatar */}
          <div className="relative">
            <div className="w-24 h-24 bg-[#4FD1C5] border-4 border-black dark:border-white shadow-pixel flex items-center justify-center overflow-hidden">
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full scale-[0.8]">
                <rect x="8" y="4" width="8" height="8" fill="#FCD34D" />
                <rect x="8" y="4" width="8" height="2" fill="#DAA520" />
                <rect x="10" y="7" width="1" height="1" fill="#000000" />
                <rect x="13" y="7" width="1" height="1" fill="#000000" />
                <rect x="8" y="12" width="8" height="8" fill="#3B82F6" />
                <rect x="10" y="12" width="4" height="2" fill="#FCD34D" />
                <path d="M8 12H6V20H8V12Z" fill="#1D4ED8" />
                <path d="M18 12H16V20H18V12Z" fill="#1D4ED8" />
              </svg>
            </div>
            <div className="absolute -bottom-2 -right-2 bg-green-500 border-2 border-black w-6 h-6 flex items-center justify-center">
              <span className="material-icons text-white text-xs">check</span>
            </div>
          </div>

          {/* Address with Copy */}
          <div className="w-full text-center space-y-2">
            <div className="flex items-center justify-center gap-2 bg-gray-100 dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-600 py-2 px-3">
              <span className="font-mono text-sm text-gray-700 dark:text-gray-300 font-bold">
                {displayAddress}
              </span>
              <button
                onClick={handleCopy}
                className="text-gray-400 hover:text-primary transition-colors"
                title={copied ? 'Copied!' : 'Copy address'}
              >
                <span className="material-icons text-sm">
                  {copied ? 'check' : 'content_copy'}
                </span>
              </button>
            </div>

            {/* Balance */}
            <div className="font-display font-bold text-2xl text-primary tracking-tight font-numbers">
              {formattedBalance || `0 ${tokenSymbol}`}
            </div>
          </div>

          {/* Disconnect Button */}
          <div className="w-full pt-4 border-t-2 border-dashed border-gray-300 dark:border-gray-700">
            <button
              onClick={handleDisconnect}
              className="w-full py-3 bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 font-bold border-2 border-red-200 dark:border-red-800 hover:bg-red-200 dark:hover:bg-red-900/40 transition-all text-sm uppercase tracking-wide flex items-center justify-center gap-2"
            >
              Disconnect
              <span className="material-icons text-sm">logout</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
