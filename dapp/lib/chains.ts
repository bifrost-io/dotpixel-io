import { defineChain } from 'viem';

/**
 * Polkadot Hub TestNet (Paseo)
 * Chain ID: 420420417
 * Native Token: PAS
 */
export const polkadotHubTestnet = defineChain({
  id: 420420417,
  name: 'Polkadot Hub TestNet',
  nativeCurrency: {
    name: 'Paseo',
    symbol: 'PAS',
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: ['https://eth-rpc-testnet.polkadot.io/'],
    },
  },
  blockExplorers: {
    default: {
      name: 'Blockscout',
      url: 'https://blockscout-testnet.polkadot.io',
    },
  },
  testnet: true,
});

/**
 * Polkadot Hub MainNet
 * Chain ID: 420420421 (placeholder - needs confirmation)
 * Native Token: DOT
 */
export const polkadotHubMainnet = defineChain({
  id: 420420421,
  name: 'Polkadot Hub',
  nativeCurrency: {
    name: 'Polkadot',
    symbol: 'DOT',
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: ['https://rpc.polkadot.io'],
    },
  },
  blockExplorers: {
    default: {
      name: 'Blockscout',
      url: 'https://blockscout.polkadot.io',
    },
  },
  testnet: false,
});

export const supportedChains = [polkadotHubTestnet, polkadotHubMainnet] as const;

/** Get native token symbol for a given chain ID */
export function getTokenSymbol(chainId: number | undefined): string {
  if (chainId === polkadotHubMainnet.id) return 'DOT';
  return 'PAS'; // default to TestNet
}

/** Get block explorer URL for a given chain ID */
export function getBlockExplorerUrl(chainId: number | undefined): string {
  if (chainId === polkadotHubMainnet.id) {
    return polkadotHubMainnet.blockExplorers.default.url;
  }
  return polkadotHubTestnet.blockExplorers.default.url;
}
