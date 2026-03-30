'use client';

import { useEffect, useCallback } from 'react';
import { useAccount, useBalance, useConnect, useDisconnect, useChainId, useSwitchChain } from 'wagmi';
import { formatUnits } from 'viem';
import { getTokenSymbol, getBlockExplorerUrl, polkadotHubTestnet } from '@/lib/chains';

const TARGET_CHAIN_ID = polkadotHubTestnet.id;

/**
 * Add the target network to wallet via wallet_addEthereumChain RPC.
 * Falls back when switchChain fails (network not yet added to wallet).
 */
async function addNetworkToWallet(): Promise<boolean> {
  const ethereum = typeof window !== 'undefined' ? (window as unknown as { ethereum?: { request: (args: { method: string; params?: unknown[] }) => Promise<unknown> } }).ethereum : undefined;
  if (!ethereum) return false;
  try {
    await ethereum.request({
      method: 'wallet_addEthereumChain',
      params: [
        {
          chainId: `0x${TARGET_CHAIN_ID.toString(16)}`,
          chainName: polkadotHubTestnet.name,
          nativeCurrency: polkadotHubTestnet.nativeCurrency,
          rpcUrls: polkadotHubTestnet.rpcUrls.default.http,
          blockExplorerUrls: [polkadotHubTestnet.blockExplorers.default.url],
        },
      ],
    });
    return true;
  } catch (e) {
    console.error('[useWallet] Failed to add network:', e);
    return false;
  }
}

/**
 * Unified wallet hook wrapping wagmi hooks
 * Provides a cleaner API for wallet operations
 */
export function useWallet() {
  const { address, isConnected, isConnecting, isReconnecting, chain } = useAccount();
  const { connect, connectors, isPending: isConnectPending, error: connectError } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();
  const chainId = useChainId();
  const tokenSymbol = getTokenSymbol(chainId);
  const blockExplorerUrl = getBlockExplorerUrl(chainId);

  // Check actual wallet chain, not wagmi default
  const isWrongNetwork = isConnected && chain?.id !== TARGET_CHAIN_ID;

  // Switch to correct network, add it if wallet doesn't have it
  const ensureCorrectNetwork = useCallback(async (): Promise<boolean> => {
    if (!isWrongNetwork) return true;
    try {
      switchChain({ chainId: TARGET_CHAIN_ID });
      return true;
    } catch {
      // switchChain failed — network probably not in wallet, try adding it
      const added = await addNetworkToWallet();
      if (added) {
        try {
          switchChain({ chainId: TARGET_CHAIN_ID });
          return true;
        } catch {
          return false;
        }
      }
      return false;
    }
  }, [isWrongNetwork, switchChain]);

  // Auto-switch on connect if wrong network
  useEffect(() => {
    if (isWrongNetwork) {
      ensureCorrectNetwork();
    }
  }, [isConnected, isWrongNetwork, ensureCorrectNetwork]);

  const { data: balanceData, isLoading: isBalanceLoading } = useBalance({
    address,
    query: {
      enabled: isConnected && !!address,
      refetchInterval: 10000,
    },
  });

  const balance = balanceData
    ? {
        value: balanceData.value,
        formatted: formatUnits(balanceData.value, balanceData.decimals),
        symbol: balanceData.symbol,
        decimals: balanceData.decimals,
      }
    : null;

  const formattedBalance = balance
    ? `${parseFloat(balance.formatted).toFixed(4)} ${balance.symbol}`
    : null;

  return {
    // Connection state
    isConnected,
    isConnecting: isConnecting || isReconnecting || isConnectPending,
    address,
    chainId,

    // Balance
    balance,
    formattedBalance,
    isBalanceLoading,
    tokenSymbol,
    blockExplorerUrl,

    // Network
    isWrongNetwork,
    ensureCorrectNetwork,

    // Actions
    connect,
    disconnect,
    connectors,

    // Errors
    connectError,
  };
}
