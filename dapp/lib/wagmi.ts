import { http, createConfig, createStorage } from 'wagmi';
import { injected, walletConnect } from 'wagmi/connectors';
import { polkadotHubTestnet, polkadotHubMainnet } from './chains';

// WalletConnect Project ID - 需要从 https://cloud.walletconnect.com 获取
const WALLETCONNECT_PROJECT_ID = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || '';

export const wagmiConfig = createConfig({
  chains: [polkadotHubTestnet, polkadotHubMainnet],
  connectors: [
    injected({
      shimDisconnect: true,
    }),
    ...(WALLETCONNECT_PROJECT_ID
      ? [
          walletConnect({
            projectId: WALLETCONNECT_PROJECT_ID,
            metadata: {
              name: 'DotPixel',
              description: 'A collaborative pixel art game built on Polkadot',
              url: typeof window !== 'undefined' ? window.location.origin : 'https://dotpixel.app',
              icons: ['https://dotpixel.app/icon.png'],
            },
            showQrModal: true,
          }),
        ]
      : []),
  ],
  transports: {
    [polkadotHubTestnet.id]: http(),
    [polkadotHubMainnet.id]: http(),
  },
  storage: createStorage({
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
    key: 'dotpixel-wallet',
  }),
  ssr: true,
});

declare module 'wagmi' {
  interface Register {
    config: typeof wagmiConfig;
  }
}
