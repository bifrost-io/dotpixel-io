'use client';

import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { useIsRegistered } from '@/hooks/useContract';
import { useReferralStorage } from '@/hooks/useReferral';
import { useModalStore } from '@/store';

export function ReferralBanner() {
  const { address, isConnected } = useAccount();
  const { data: isRegistered, isLoading } = useIsRegistered(address as `0x${string}` | undefined);
  const { getReferrer, isBannerDismissed, dismissBanner } = useReferralStorage();
  const { openModal } = useModalStore();

  const [hasReferrer, setHasReferrer] = useState(() => !!getReferrer());
  const [dismissed, setDismissed] = useState(() => isBannerDismissed());

  // Re-check referrer once after mount (ReferralProvider may write to localStorage after initial render)
  useEffect(() => {
    const timer = setTimeout(() => {
      setHasReferrer(!!getReferrer());
    }, 100);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Don't show while loading registration status
  if (isLoading) return null;

  // Show banner when: has referrer + not registered + not dismissed
  // Connected but not registered: show "Register" button
  // Not connected: show "Connect Wallet" button
  const showBanner = hasReferrer && !isRegistered && !dismissed;

  if (!showBanner) return null;

  const handleAction = () => {
    if (isConnected) {
      openModal('register');
    } else {
      openModal('wallet');
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    dismissBanner();
  };

  return (
    <div className="w-full bg-gradient-to-r from-primary to-purple-600 border-b-4 border-black dark:border-white px-4 py-2 sm:py-3 flex items-center justify-center gap-3 sm:gap-4 relative shrink-0 z-40">
      {/* Background pixel pattern */}
      <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.15)_1px,transparent_1px)] bg-[length:6px_6px] pointer-events-none"></div>

      <div className="relative flex items-center gap-2 text-white">
        <span className="material-icons text-yellow-300 text-lg hidden sm:inline">celebration</span>
        <span className="font-bold text-xs sm:text-sm tracking-wide">
          You&apos;ve been invited! Connect your wallet to register.
        </span>
      </div>

      {/* Action Button */}
      <button
        onClick={handleAction}
        className="relative bg-white text-primary px-3 sm:px-4 py-1.5 border-2 border-black font-bold text-xs uppercase tracking-wider shadow-[2px_2px_0_0_rgba(0,0,0,0.3)] active:shadow-none active:translate-y-[1px] transition-all hover:bg-gray-100 whitespace-nowrap"
      >
        {isConnected ? 'Register Now' : 'Connect Wallet'}
      </button>

      {/* Close button */}
      <button
        onClick={handleDismiss}
        className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-white/70 hover:text-white transition-colors"
      >
        <span className="material-icons text-sm">close</span>
      </button>
    </div>
  );
}
