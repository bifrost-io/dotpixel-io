import { formatEther } from 'viem';

/** Format bigint PAS value with up to 4 significant decimals (e.g. "3,900.05") */
export function formatPAS(value: bigint): string {
  const num = parseFloat(formatEther(value));
  const int = Math.floor(Math.abs(num));
  const frac = Math.abs(num) - int;
  const sign = num < 0 ? '-' : '';
  if (frac < 0.0001) return `${sign}${int.toLocaleString('en-US')}`;
  // Show up to 4 decimals, trim trailing zeros
  const decimals = frac.toFixed(4).slice(2).replace(/0+$/, '');
  return `${sign}${int.toLocaleString('en-US')}.${decimals}`;
}

/** Format bigint PAS value as integer with commas (e.g. "3,900") */
export function formatPASInt(value: bigint): string {
  const num = parseFloat(formatEther(value));
  return Math.floor(num).toLocaleString('en-US');
}

/** Shorten an address to 0x1234...5678 format */
export function shortAddr(addr: string): string {
  if (!addr || addr === '0x0') return '--';
  const lower = addr.toLowerCase();
  return `${lower.slice(0, 6)}...${lower.slice(-4)}`;
}
