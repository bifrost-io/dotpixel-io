'use client';

import { formatEther } from 'viem';
import { useChainId } from 'wagmi';
import { useModalStore, useCanvasStore } from '@/store';
import { useWallet } from '@/hooks/useWallet';
import { getBlockExplorerUrl } from '@/lib/chains';

export function SuccessModal() {
  const { closeModal } = useModalStore();
  const { lastPurchaseDetails } = useCanvasStore();
  const { tokenSymbol } = useWallet();
  const chainId = useChainId();
  const explorerUrl = getBlockExplorerUrl(chainId);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-surface-light dark:bg-surface-dark border-4 border-black w-[400px] max-w-[90%] max-h-[80vh] shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] relative flex flex-col animate-in zoom-in-95 duration-200">
        <div className="bg-primary px-4 py-3 font-display font-bold text-lg uppercase tracking-widest flex justify-between items-center border-b-4 border-black">
          <span className="text-white drop-shadow-md">Purchase Successful</span>
          <button
            onClick={() => closeModal('success')}
            className="bg-black text-white w-8 h-8 flex items-center justify-center border-2 border-white shadow-[2px_2px_0_0_rgba(0,0,0,0.5)] hover:bg-gray-800 active:translate-y-[2px] active:shadow-none transition-all group"
          >
            <span className="font-bold text-sm font-sans group-hover:scale-110 transition-transform">X</span>
          </button>
        </div>
        <div className="p-8 flex flex-col items-center text-center overflow-y-auto">
          <div className="w-20 h-20 mb-6 flex items-center justify-center bg-green-100 dark:bg-green-900/30 border-4 border-black rounded-none shadow-pixel relative">
            <span className="material-icons text-5xl text-green-600">check</span>
          </div>
          <h2 className="text-2xl font-bold mb-6 text-black dark:text-white uppercase tracking-tight leading-none">
            Purchase
            <br />
            <span className="text-green-600 dark:text-green-400">Successful!</span>
          </h2>
          <div className="w-full bg-gray-100 dark:bg-gray-800/50 border-2 border-black p-4 mb-6 space-y-2">
            <div className="flex justify-between items-center border-b border-dashed border-gray-400 dark:border-gray-600 pb-2 mb-2">
              <span className="text-gray-600 dark:text-gray-400 text-sm font-bold uppercase">Pixels Added</span>
              <span className="text-lg font-bold text-black dark:text-white font-numbers">{lastPurchaseDetails?.count || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600 dark:text-gray-400 text-sm font-bold uppercase">Total Paid</span>
              <span className="text-lg font-bold text-primary font-numbers">{lastPurchaseDetails?.cost ? formatEther(lastPurchaseDetails.cost) : '0'} {tokenSymbol}</span>
            </div>
            {lastPurchaseDetails?.batchCount && lastPurchaseDetails.batchCount > 1 && (
              <div className="flex justify-between items-center border-t border-dashed border-gray-400 dark:border-gray-600 pt-2 mt-2">
                <span className="text-gray-600 dark:text-gray-400 text-sm font-bold uppercase">Batches</span>
                <span className="text-lg font-bold text-black dark:text-white font-numbers">{lastPurchaseDetails.batchCount}</span>
              </div>
            )}
          </div>
          <div className="w-full flex flex-col gap-3">
            {lastPurchaseDetails?.batchTxHashes && lastPurchaseDetails.batchTxHashes.length > 1 ? (
              lastPurchaseDetails.batchTxHashes.map((hash, i) => (
                <a
                  key={hash}
                  href={`${explorerUrl}/tx/${hash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-bold border-2 border-black dark:border-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-black dark:hover:text-white transition-all text-xs uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  Batch {i + 1} on Explorer <span className="material-icons text-sm">open_in_new</span>
                </a>
              ))
            ) : (
              <a
                href={lastPurchaseDetails?.txHash ? `${explorerUrl}/tx/${lastPurchaseDetails.txHash}` : explorerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-bold border-2 border-black dark:border-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-black dark:hover:text-white transition-all text-xs uppercase tracking-wider flex items-center justify-center gap-2"
              >
                View on Explorer <span className="material-icons text-sm">open_in_new</span>
              </a>
            )}
            <button
              onClick={() => closeModal('success')}
              className="w-full py-3 bg-primary text-white font-bold border-2 border-black dark:border-white shadow-pixel active:shadow-none active:translate-y-1 active:translate-x-1 hover:bg-primary-hover transition-all text-sm uppercase tracking-wide"
            >
              Back to Game
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
