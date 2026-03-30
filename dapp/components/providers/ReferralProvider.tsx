'use client';

import { useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAccount } from 'wagmi';
import { useIsRegistered } from '@/hooks/useContract';
import { useReferralStorage, parseRefFromSearchParams } from '@/hooks/useReferral';
import { useModalStore } from '@/store/useModalStore';

/**
 * ReferralProvider — side-effect component that:
 * 1. Parses ?ref= URL param and stores to localStorage (first-touch-wins)
 * 2. Cleans ref from URL via history.replaceState
 * 3. Auto-opens RegisterModal when: has referrer + connected + not registered
 * 4. Clears stored referrer when user is already registered
 */
export function ReferralProvider() {
  const searchParams = useSearchParams();
  const { address, isConnected } = useAccount();
  const { data: isRegistered, isLoading: isRegisteredLoading } = useIsRegistered(address as `0x${string}` | undefined);
  const { getReferrer, setReferrer, clearReferrer } = useReferralStorage();
  const openModal = useModalStore(state => state.openModal);
  const isRegisterOpen = useModalStore(state => state.openModals.has('register'));

  // Track if we've already triggered auto-popup this session
  const hasTriggeredRef = useRef(false);
  // Track if old format was detected
  const oldFormatDetectedRef = useRef(false);

  // Step 1: Parse URL ?ref= param on mount
  useEffect(() => {
    const { address: refAddress, isOldFormat } = parseRefFromSearchParams(searchParams, address);

    if (isOldFormat) {
      oldFormatDetectedRef.current = true;
    }

    if (refAddress) {
      setReferrer(refAddress);
    }

    // Clean ref from URL without triggering re-render
    if (searchParams.has('ref')) {
      const url = new URL(window.location.href);
      url.searchParams.delete('ref');
      window.history.replaceState(null, '', url.pathname + url.search);
    }
  }, [searchParams, address, setReferrer]);

  // Step 2: Auto-trigger registration when conditions are met
  useEffect(() => {
    // Wait for registration status to load
    if (isRegisteredLoading) return;

    // Already registered — clear stored referrer silently (only if one exists)
    if (isRegistered) {
      if (getReferrer()) clearReferrer();
      return;
    }

    // Not connected — do nothing (banner will show instead)
    if (!isConnected || !address) return;

    // Already triggered or modal already open
    if (hasTriggeredRef.current || isRegisterOpen) return;

    // Has a stored referrer and not registered — auto-open register modal
    const storedReferrer = getReferrer();
    if (storedReferrer) {
      hasTriggeredRef.current = true;
      openModal('register');
    }
  }, [isConnected, address, isRegistered, isRegisteredLoading, getReferrer, clearReferrer, openModal, isRegisterOpen]);

  return null; // Pure side-effect component
}
