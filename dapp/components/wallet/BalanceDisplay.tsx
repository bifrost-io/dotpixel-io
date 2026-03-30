'use client';

import { useBalance, useAccount } from 'wagmi';
import { formatUnits } from 'viem';

interface BalanceDisplayProps {
  className?: string;
  showSymbol?: boolean;
}

export function BalanceDisplay({ className = '', showSymbol = true }: BalanceDisplayProps) {
  const { address, isConnected } = useAccount();
  const { data: balance, isLoading, isError } = useBalance({
    address,
    query: {
      enabled: isConnected && !!address,
      refetchInterval: 10000, // Refetch every 10 seconds
    },
  });

  if (!isConnected) {
    return null;
  }

  if (isLoading) {
    return (
      <span className={`font-numbers animate-pulse ${className}`}>
        ---.----
      </span>
    );
  }

  if (isError || !balance) {
    return (
      <span className={`font-numbers text-red-500 ${className}`}>
        Error
      </span>
    );
  }

  const formattedBalance = formatBalance(balance.value, balance.decimals);

  return (
    <span className={`font-numbers ${className}`}>
      {formattedBalance}
      {showSymbol && <span className="ml-1 text-sm">{balance.symbol}</span>}
    </span>
  );
}

function formatBalance(value: bigint, decimals: number): string {
  const formatted = formatUnits(value, decimals);
  const num = parseFloat(formatted);

  if (num === 0) return '0';
  if (num < 0.0001) return '<0.0001';
  if (num < 1) return num.toFixed(4);
  if (num < 1000) return num.toFixed(2);
  if (num < 1000000) return `${(num / 1000).toFixed(2)}K`;
  return `${(num / 1000000).toFixed(2)}M`;
}
