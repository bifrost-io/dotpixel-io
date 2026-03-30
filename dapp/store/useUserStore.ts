'use client';

import { create } from 'zustand';
import type { Transaction } from '@/types';

interface UserStore {
  transactions: Transaction[];

  // Actions
  addTransaction: (tx: Transaction) => void;
  setTransactions: (txs: Transaction[]) => void;
  prependTransaction: (tx: Transaction) => void;
}

export const useUserStore = create<UserStore>((set) => ({
  transactions: [],

  addTransaction: (tx) => {
    set((state) => ({
      transactions: [tx, ...state.transactions],
    }));
  },

  setTransactions: (txs) => {
    set({ transactions: txs });
  },

  prependTransaction: (tx) => {
    set((state) => ({
      transactions: [tx, ...state.transactions.filter((t) => t.id !== tx.id)],
    }));
  },
}));
