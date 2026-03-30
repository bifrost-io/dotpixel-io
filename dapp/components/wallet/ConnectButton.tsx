'use client';

import { useAccount } from 'wagmi';
import { useModalStore } from '@/store';
import { AccountInfo } from './AccountInfo';

interface ConnectButtonProps {
  className?: string;
}

export function ConnectButton({ className = '' }: ConnectButtonProps) {
  const { isConnected, isConnecting } = useAccount();
  const { openModal } = useModalStore();

  if (isConnected) {
    return <AccountInfo className={className} />;
  }

  if (isConnecting) {
    return (
      <button
        disabled
        className={`px-4 py-2 bg-primary text-white rounded-lg flex items-center gap-2 opacity-75 ${className}`}
      >
        <span className="material-icons animate-spin text-lg">sync</span>
        Connecting...
      </button>
    );
  }

  return (
    <button
      onClick={() => openModal('wallet')}
      className={`px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-lg shadow-pixel hover:shadow-pixel-hover transition-all flex items-center gap-2 ${className}`}
    >
      <span className="material-icons text-lg">account_balance_wallet</span>
      Connect Wallet
    </button>
  );
}
