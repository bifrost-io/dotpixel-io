'use client';

import { useAccount, useSwitchChain, useChainId } from 'wagmi';
import { BaseError } from 'viem';
import { useState, useEffect } from 'react';
import { polkadotHubTestnet, polkadotHubMainnet } from '@/lib/chains';
import { useToastStore } from '@/store/useToastStore';

interface NetworkSwitcherProps {
  className?: string;
}

const networks = [
  { chain: polkadotHubTestnet, label: 'TestNet', color: 'bg-yellow-500', enabled: true },
  { chain: polkadotHubMainnet, label: 'MainNet', color: 'bg-green-500', enabled: false },
];

export function NetworkSwitcher({ className = '' }: NetworkSwitcherProps) {
  const { isConnected } = useAccount();
  const chainId = useChainId();
  const { switchChain, isPending, error, reset } = useSwitchChain();
  const [showDropdown, setShowDropdown] = useState(false);
  const addToast = useToastStore((s) => s.addToast);

  useEffect(() => {
    if (!error) return;
    addToast({
      type: 'error',
      title: 'Network Switch Failed',
      message: error instanceof BaseError ? error.shortMessage : error.message,
    });
    reset();
  }, [error, addToast, reset]);

  if (!isConnected) {
    return null;
  }

  const currentNetwork = networks.find((n) => n.chain.id === chainId);

  const handleNetworkClick = (net: typeof networks[number]) => {
    if (chainId === net.chain.id) return;
    if (!net.enabled) {
      addToast({
        type: 'warning',
        title: 'Coming Soon',
        message: 'MainNet is not yet available. Only TestNet is open for now.',
      });
      setShowDropdown(false);
      return;
    }
    switchChain({ chainId: net.chain.id });
    setShowDropdown(false);
  };

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        disabled={isPending}
        className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
      >
        <span className={`w-2 h-2 rounded-full ${currentNetwork?.color || 'bg-gray-400'}`} />
        <span className="text-sm font-medium">
          {isPending ? 'Switching...' : currentNetwork?.label || 'Unknown'}
        </span>
        <span className="material-icons text-sm">expand_more</span>
      </button>

      {showDropdown && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowDropdown(false)}
          />
          <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-surface-dark border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50 overflow-hidden">
            <div className="p-2 border-b border-gray-200 dark:border-gray-700">
              <span className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                Select Network
              </span>
            </div>
            <div className="p-1">
              {networks.map((net) => (
                <button
                  key={net.chain.id}
                  onClick={() => handleNetworkClick(net)}
                  disabled={chainId === net.chain.id}
                  className={`w-full flex items-center gap-3 p-2 rounded-lg transition-colors text-left ${
                    chainId === net.chain.id
                      ? 'bg-primary/10 text-primary cursor-default'
                      : !net.enabled
                        ? 'opacity-60 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer'
                        : 'hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
                >
                  <span className={`w-3 h-3 rounded-full ${net.color}`} />
                  <div className="flex-1">
                    <div className="font-medium text-sm">
                      {net.label}
                      {!net.enabled && (
                        <span className="ml-1.5 text-[10px] text-gray-400 font-normal">Soon</span>
                      )}
                    </div>
                    <div className="text-xs text-gray-500">{net.chain.name}</div>
                  </div>
                  {chainId === net.chain.id && (
                    <span className="material-icons text-primary text-lg">check</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
