'use client';

import { useAccount, useDisconnect, useChainId } from 'wagmi';
import { BalanceDisplay } from './BalanceDisplay';
import { polkadotHubTestnet, polkadotHubMainnet } from '@/lib/chains';

interface AccountInfoProps {
  className?: string;
}

export function AccountInfo({ className = '' }: AccountInfoProps) {
  const { address, isConnected } = useAccount();
  const { disconnect } = useDisconnect();
  const chainId = useChainId();

  if (!isConnected || !address) {
    return null;
  }

  const shortAddress = `${address.toLowerCase().slice(0, 6)}...${address.toLowerCase().slice(-4)}`;
  const networkName = chainId === polkadotHubTestnet.id
    ? 'TestNet'
    : chainId === polkadotHubMainnet.id
      ? 'MainNet'
      : 'Unknown';

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="flex flex-col items-end">
        <div className="flex items-center gap-2">
          <span className="text-xs px-2 py-0.5 bg-primary/20 text-primary rounded">
            {networkName}
          </span>
          <span className="font-mono text-sm">{shortAddress}</span>
        </div>
        <BalanceDisplay className="text-sm text-gray-600 dark:text-gray-400" />
      </div>
      <button
        onClick={() => disconnect()}
        className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
        title="Disconnect"
      >
        <span className="material-icons text-xl">logout</span>
      </button>
    </div>
  );
}
