import { getAddress } from 'viem';
import { DOT_PIXEL_ABI } from './abi/DotPixel';

const FALLBACK_ADDRESS = '0x91595947E259c0552e6566dBfBF6CEcB67395983' as const;

function validateContractAddress(raw: string | undefined): `0x${string}` {
  if (!raw) return FALLBACK_ADDRESS;
  try {
    return getAddress(raw);
  } catch {
    console.warn('[Contract] Invalid CONTRACT_ADDRESS, using fallback:', raw);
    return FALLBACK_ADDRESS;
  }
}

/**
 * Contract addresses per network
 */
export const CONTRACT_ADDRESSES = {
  // Polkadot Hub TestNet
  420420417: {
    dotPixel: validateContractAddress(process.env.NEXT_PUBLIC_CONTRACT_ADDRESS),
  },
  // Polkadot Hub MainNet (not deployed yet)
  420420421: {
    dotPixel: '0x0000000000000000000000000000000000000000' as `0x${string}`,
  },
} as const;

export { DOT_PIXEL_ABI };

export type SupportedChainId = keyof typeof CONTRACT_ADDRESSES;

export function getContractAddress(chainId: number, contract: 'dotPixel'): `0x${string}` | undefined {
  const addresses = CONTRACT_ADDRESSES[chainId as SupportedChainId];
  return addresses?.[contract];
}

/** Verify contract is reachable by calling currentRound() */
export async function verifyContractReachable(
  readContract: (config: { address: `0x${string}`; abi: typeof DOT_PIXEL_ABI; functionName: string }) => Promise<unknown>,
  chainId: number
): Promise<boolean> {
  const address = getContractAddress(chainId, 'dotPixel');
  if (!address || address === '0x0000000000000000000000000000000000000000') return false;
  try {
    const round = await readContract({ address, abi: DOT_PIXEL_ABI, functionName: 'currentRound' });
    return typeof round === 'bigint';
  } catch {
    return false;
  }
}

// Contract constants (hardcoded since they are internal constant in contract)
export const CONTRACT_CONSTANTS = {
  BPS: 1000n,
  INIT_PRICE: 100000000000000000n, // 0.1 PAS
  PROTOCOL_FEE_BPS: 20n,
  PREMIUM_BPS: 1350n,
  CANVAS_SIZE: 1000,
} as const;

/** Convert hex color string to contract Color struct */
export function hexToContractColor(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  return {
    r: parseInt(clean.substring(0, 2), 16),
    g: parseInt(clean.substring(2, 4), 16),
    b: parseInt(clean.substring(4, 6), 16),
  };
}

/** Convert contract Color struct to uppercase hex color string */
export function contractColorToHex(color: { r: number; g: number; b: number }): string {
  const toHex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(color.r)}${toHex(color.g)}${toHex(color.b)}`;
}

/** Calculate price breakdown for a pixel */
export function calculatePriceBreakdown(isFirstBuy: boolean, lastPixelPrice: bigint) {
  const { BPS, INIT_PRICE, PROTOCOL_FEE_BPS, PREMIUM_BPS } = CONTRACT_CONSTANTS;

  if (isFirstBuy) {
    const protocolFee = (INIT_PRICE * PROTOCOL_FEE_BPS) / BPS;
    return { basePrice: INIT_PRICE, premium: 0n, protocolFee, total: INIT_PRICE + protocolFee };
  }

  const currentPrice = (lastPixelPrice * PREMIUM_BPS) / BPS;
  const protocolFee = (currentPrice * PROTOCOL_FEE_BPS) / BPS;
  const premium = currentPrice - lastPixelPrice;
  return { basePrice: lastPixelPrice, premium, protocolFee, total: currentPrice + protocolFee };
}
