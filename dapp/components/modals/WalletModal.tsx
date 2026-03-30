'use client';

import { useModalStore } from '@/store';
import { useWallet } from '@/hooks/useWallet';

export function WalletModal() {
  const { connect, connectors, isConnecting } = useWallet();
  const { closeModal } = useModalStore();

  const handleConnect = async (connector: (typeof connectors)[number]) => {
    connect({ connector });
    closeModal('wallet');
  };

  // Get connector icon
  const getConnectorIcon = (name: string) => {
    const lowerName = name.toLowerCase();
    if (lowerName.includes('metamask')) {
      return (
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M4 4H7V2H4V4Z" fill="#E2761B" />
          <path d="M17 4H20V2H17V4Z" fill="#E2761B" />
          <path d="M7 5H17V12H20V15H17V18H7V15H4V12H7V5Z" fill="#F6851B" />
          <path d="M9 8H11V10H9V8Z" fill="#763D16" />
          <path d="M13 8H15V10H13V8Z" fill="#763D16" />
          <path d="M10 13H14V15H10V13Z" fill="#763D16" />
        </svg>
      );
    }
    if (lowerName.includes('walletconnect')) {
      return (
        <svg width="48" height="32" viewBox="0 0 24 16" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M2 8H6V10H2V8Z" fill="#3B99FC" />
          <path d="M6 6H10V8H6V6Z" fill="#3B99FC" />
          <path d="M10 8H14V10H10V8Z" fill="#3B99FC" />
          <path d="M14 6H18V8H14V6Z" fill="#3B99FC" />
          <path d="M18 8H22V10H18V8Z" fill="#3B99FC" />
        </svg>
      );
    }
    if (lowerName.includes('coinbase')) {
      return (
        <svg width="40" height="40" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M7 2H13V4H16V7H18V13H16V16H13V18H7V16H4V13H2V7H4V4H7V2Z" fill="#0052FF" />
          <rect x="8" y="8" width="4" height="4" fill="white" />
        </svg>
      );
    }
    // Default wallet icon
    return (
      <span className="material-icons text-4xl text-primary">account_balance_wallet</span>
    );
  };

  // Get connector description
  const getConnectorDescription = (name: string) => {
    const lowerName = name.toLowerCase();
    if (lowerName.includes('metamask')) return 'Connect using browser wallet';
    if (lowerName.includes('walletconnect')) return 'Mobile wallet connection';
    if (lowerName.includes('coinbase')) return 'Coinbase Wallet';
    if (lowerName.includes('injected')) return 'Browser extension';
    return 'Connect wallet';
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white dark:bg-surface-dark border-4 border-black dark:border-white shadow-[8px_8px_0_0_rgba(0,0,0,1)] dark:shadow-[8px_8px_0_0_rgba(255,255,255,0.2)] relative transform transition-all">
        <div className="bg-primary p-4 border-b-4 border-black dark:border-white flex justify-between items-center">
          <h2 className="text-white font-display font-bold text-xl tracking-widest uppercase drop-shadow-[2px_2px_0_rgba(0,0,0,0.4)]">
            Select Wallet
          </h2>
          <button
            onClick={() => closeModal('wallet')}
            className="w-8 h-8 bg-white border-2 border-black flex items-center justify-center hover:bg-gray-200 shadow-[2px_2px_0_0_rgba(0,0,0,1)] active:translate-y-[2px] active:shadow-none transition-all"
          >
            <span className="material-icons text-black font-bold text-lg">close</span>
          </button>
        </div>
        <div className="p-6 space-y-4">
          {connectors.map((connector) => (
            <button
              key={connector.uid}
              onClick={() => handleConnect(connector)}
              disabled={isConnecting}
              className="w-full group bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700 border-4 border-black dark:border-white p-4 flex items-center gap-6 transition-all hover:-translate-y-1 hover:shadow-[4px_4px_0_0_rgba(0,0,0,1)] dark:hover:shadow-[4px_4px_0_0_rgba(255,255,255,0.2)] active:translate-y-0 active:shadow-none disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="w-12 h-12 shrink-0 flex items-center justify-center">
                {getConnectorIcon(connector.name)}
              </div>
              <div className="flex-1 text-left">
                <div className="font-display font-bold text-xl text-gray-900 dark:text-white tracking-wide">
                  {connector.name}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400 font-sans">
                  {getConnectorDescription(connector.name)}
                </div>
              </div>
              {isConnecting && (
                <span className="material-icons animate-spin text-primary">sync</span>
              )}
            </button>
          ))}

          {connectors.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <span className="material-icons text-4xl mb-2">warning</span>
              <p>No wallet connectors available</p>
              <p className="text-sm">Please install MetaMask or another wallet</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
