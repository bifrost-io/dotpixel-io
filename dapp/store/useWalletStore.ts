'use client';

import { create } from 'zustand';

interface WalletStore {
  isConnected: boolean;
  address: string | null;
  balance: string;

  // Actions
  connect: () => Promise<void>;
  disconnect: () => void;
  setBalance: (balance: string) => void;
}

export const useWalletStore = create<WalletStore>((set) => ({
  isConnected: false,
  address: null,
  balance: '0',

  connect: async () => {
    // SIMULATION: Connecting to wallet
    // TODO: Replace with actual Polkadot extension integration
    // Recommended libraries: @polkadot/extension-dapp, @talismn/connect-components
    return new Promise<void>((resolve) => {
      setTimeout(() => {
        set({
          isConnected: true,
          address: '0x7D2...8E2e',
          balance: '142.5', // Mock PAS balance
        });
        resolve();
      }, 500);
    });
  },

  disconnect: () => {
    set({
      isConnected: false,
      address: null,
      balance: '0',
    });
  },

  setBalance: (balance: string) => {
    set({ balance });
  },
}));
