'use client';

import { useEffect } from 'react';
import { useWallet } from '@/hooks/useWallet';
import { usePrincipalClaimable, usePremiumClaimable, useInviterRewardClaimable, useClaim } from '@/hooks/useContract';
import { formatPAS } from '@/lib/format';

interface ClaimCardProps {
  tokenSymbol: string;
  /** Compact mode for GameSidebar (less padding, smaller text) */
  compact?: boolean;
}

export function ClaimCard({ tokenSymbol, compact = false }: ClaimCardProps) {
  const { address } = useWallet();
  const addr = address as `0x${string}` | undefined;
  const { data: principalRaw, isLoading: loadingPrincipal } = usePrincipalClaimable(addr);
  const { data: premiumRaw, isLoading: loadingPremium } = usePremiumClaimable(addr);
  const { data: inviterRaw, isLoading: loadingInviter } = useInviterRewardClaimable(addr);
  const isLoadingBalance = loadingPrincipal || loadingPremium || loadingInviter;
  const claimableBalance = ((principalRaw as bigint) ?? 0n) + ((premiumRaw as bigint) ?? 0n) + ((inviterRaw as bigint) ?? 0n);

  const { claim, isPending, isConfirming, isSuccess, error, reset } = useClaim();

  const handleClaim = () => {
    claim(claimableBalance);
  };

  // Reset state after success/error display (guarded against ongoing tx)
  const hasError = !!error;
  useEffect(() => {
    if (!isSuccess && !hasError) return;
    const t = setTimeout(() => {
      if (!isPending && !isConfirming) reset();
    }, 3000);
    return () => clearTimeout(t);
  }, [isSuccess, hasError, isPending, isConfirming, reset]);

  const isProcessing = isPending || isConfirming;
  const isWalletConnected = !!address;
  const isDisabled = !isWalletConnected || claimableBalance === 0n || isProcessing;
  const isSmallAmount = claimableBalance > 0n && claimableBalance < 100000000000000000n; // < 0.1 PAS

  const buttonLabel = isPending ? 'SIGNING...' :
    isConfirming ? 'CONFIRMING...' :
    isSuccess ? 'CLAIMED \u2713' :
    error ? 'RETRY' :
    compact ? 'WITHDRAW' : 'WITHDRAW \u2B07';

  if (compact) {
    return (
      <div className="px-4 py-3 border-b-4 border-black dark:border-gray-700 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <span className="material-icons text-green-600 text-sm">account_balance_wallet</span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Claimable</span>
          </div>
          {claimableBalance > 0n && (
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
          )}
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-lg font-bold font-numbers text-green-700 dark:text-green-400">
            {isLoadingBalance ? '...' : `${formatPAS(claimableBalance)} ${tokenSymbol}`}
          </span>
          <button
            onClick={handleClaim}
            disabled={isDisabled}
            className={`px-3 py-1.5 text-xs font-bold uppercase border-2 border-black dark:border-white shadow-pixel active:shadow-none active:translate-y-[1px] transition-all
              ${isDisabled
                ? 'bg-gray-300 dark:bg-gray-700 text-gray-500 cursor-not-allowed'
                : 'bg-green-600 hover:bg-green-700 text-white cursor-pointer'
              }`}
          >
            {buttonLabel}
          </button>
        </div>
        {isSmallAmount && (
          <p className="text-[9px] text-gray-400 mt-1">
            Amount is small — consider waiting to save gas
          </p>
        )}
      </div>
    );
  }

  // Full mode for Dashboard
  return (
    <div className="bg-white dark:bg-gray-900 border-4 border-green-500 p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-green-600 rounded-full flex items-center justify-center">
          <span className="material-icons text-white text-lg">account_balance_wallet</span>
        </div>
        <span className="text-sm font-bold uppercase tracking-widest text-green-600">
          Earnings Balance
        </span>
      </div>

      <p className="text-xs text-gray-500 mb-4">
        Pixel resale profits & referral commissions
      </p>
      <div className="bg-green-50 dark:bg-green-900/20 p-4 mb-6">
        <div className="text-[10px] text-green-600 dark:text-green-400 font-bold uppercase tracking-wider mb-3">
          Available to Withdraw
        </div>
        <div className="text-right">
          <div className="text-4xl font-bold text-green-600 dark:text-green-400 font-numbers leading-none mb-2">
            {isLoadingBalance ? '...' : formatPAS(claimableBalance)}
          </div>
          <div className="text-sm text-green-500 dark:text-green-400 font-numbers">
            {tokenSymbol}
          </div>
        </div>
      </div>

      {isSmallAmount && (
        <p className="text-xs text-gray-400 mb-4 flex items-center gap-1">
          <span className="material-icons text-sm">info</span>
          Amount is small — consider waiting to save gas
        </p>
      )}

      <button
        onClick={handleClaim}
        disabled={isDisabled}
        className={`w-full py-4 border-4 border-black dark:border-white font-bold uppercase text-base tracking-widest transition-all
          ${isDisabled
            ? 'bg-gray-300 dark:bg-gray-700 text-gray-500 cursor-not-allowed opacity-60'
            : 'bg-green-600 hover:bg-green-700 text-white shadow-pixel active:shadow-none active:translate-y-[2px]'
          }`}
      >
        {buttonLabel}
      </button>
    </div>
  );
}
