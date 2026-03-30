'use client';

import { useCallback } from 'react';
import { isAddress, getAddress } from 'viem';

const REFERRER_KEY = 'dotpixel_referrer';
const BANNER_DISMISSED_KEY = 'dotpixel_referral_banner_dismissed';

// ─── Storage Layer ──────────────────────────────────────────────

/** Safely read from localStorage (handles Safari private mode) */
function safeGetItem(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Safely write to localStorage */
function safeSetItem(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/** Safely remove from localStorage */
function safeRemoveItem(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

// ─── Address Validation ─────────────────────────────────────────

/** Validate and normalize an Ethereum address using viem (EIP-55 checksum) */
export function validateAddress(addr: string): { valid: boolean; normalized: string | null } {
  if (!isAddress(addr)) return { valid: false, normalized: null };
  try {
    return { valid: true, normalized: getAddress(addr) };
  } catch {
    return { valid: false, normalized: null };
  }
}

/** Check if a ref string looks like the old 8-char truncated format */
export function isOldRefFormat(ref: string): boolean {
  return /^[a-fA-F0-9]{8}$/.test(ref);
}

// ─── Referral Storage Hook ──────────────────────────────────────

/** Pure storage layer for referral data — no side effects */
export function useReferralStorage() {
  const getReferrer = useCallback((): string | null => {
    const stored = safeGetItem(REFERRER_KEY);
    if (!stored) return null;
    const { valid, normalized } = validateAddress(stored);
    return valid ? normalized : null;
  }, []);

  /** Store referrer address (first-touch-wins: won't overwrite existing) */
  const setReferrer = useCallback((address: string): boolean => {
    const existing = safeGetItem(REFERRER_KEY);
    if (existing) return false; // First touch wins

    const { valid, normalized } = validateAddress(address);
    if (!valid || !normalized) return false;

    return safeSetItem(REFERRER_KEY, normalized);
  }, []);

  const clearReferrer = useCallback((): void => {
    safeRemoveItem(REFERRER_KEY);
  }, []);

  const isBannerDismissed = useCallback((): boolean => {
    return safeGetItem(BANNER_DISMISSED_KEY) === 'true';
  }, []);

  const dismissBanner = useCallback((): void => {
    safeSetItem(BANNER_DISMISSED_KEY, 'true');
  }, []);

  return {
    getReferrer,
    setReferrer,
    clearReferrer,
    isBannerDismissed,
    dismissBanner,
  };
}

// ─── Referral Link Builder ───────────────────────────────────────

/** Build a full referral link from a wallet address (uses current origin) */
export function buildReferralLink(address: string): string {
  const base = typeof window !== 'undefined' ? window.location.origin : (process.env.NEXT_PUBLIC_APP_URL || 'https://dotpixel.io');
  return `${base}/?ref=${address.toLowerCase()}`;
}

// ─── URL Parsing Utility ────────────────────────────────────────

/** Parse ?ref= from URL search params, returns { address, isOldFormat } */
export function parseRefFromSearchParams(
  searchParams: URLSearchParams,
  connectedAddress?: string | null,
): { address: string | null; isOldFormat: boolean } {
  const ref = searchParams.get('ref');
  if (!ref) return { address: null, isOldFormat: false };

  // Detect old 8-char truncated format
  if (isOldRefFormat(ref)) {
    return { address: null, isOldFormat: true };
  }

  // Validate full address
  const prefixed = ref.startsWith('0x') ? ref : `0x${ref}`;
  const { valid, normalized } = validateAddress(prefixed);
  if (!valid || !normalized) return { address: null, isOldFormat: false };

  // Self-referral check
  if (connectedAddress && normalized.toLowerCase() === connectedAddress.toLowerCase()) {
    return { address: null, isOldFormat: false };
  }

  return { address: normalized, isOldFormat: false };
}
