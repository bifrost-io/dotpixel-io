'use client';

import { useState, useEffect } from 'react';

interface DotPriceData {
  price: number | null;
  change24h: number | null;
  isLoading: boolean;
}

const BIFROST_PRICE_API = 'https://dapi.bifrost.io/api/dapp/prices';
const REFRESH_INTERVAL = 60_000; // 1 minute

/**
 * Fetches DOT price from Bifrost API.
 * PAS defaults to DOT price.
 */
export function useDotPrice(): DotPriceData {
  const [price, setPrice] = useState<number | null>(null);
  const [change24h] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const fetchPrice = async () => {
      try {
        const res = await fetch(BIFROST_PRICE_API);
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        // API returns both `dot` (number) and `DOT` (string)
        const dotPrice = typeof data.prices?.dot === 'number'
          ? data.prices.dot
          : parseFloat(data.prices?.DOT);
        if (!isNaN(dotPrice)) {
          setPrice(dotPrice);
        }
      } catch {
        // silently fail — price is non-critical
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    fetchPrice();
    const interval = setInterval(fetchPrice, REFRESH_INTERVAL);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return { price, change24h, isLoading };
}
