'use client';

import { create } from 'zustand';
import type { ModalType, PurchaseDetails } from '@/types';

// Mutually exclusive modal groups — opening one closes the others
const EXCLUSIVE_MODAL_GROUPS: ModalType[][] = [
  ['register', 'wallet', 'walletDetails'],
];

interface ModalStore {
  openModals: Set<ModalType>;
  purchaseDetails: PurchaseDetails | null;

  // Actions
  openModal: (modal: ModalType, data?: { purchaseDetails?: PurchaseDetails }) => void;
  closeModal: (modal: ModalType) => void;
  closeAll: () => void;
  isOpen: (modal: ModalType) => boolean;
}

export const useModalStore = create<ModalStore>((set, get) => ({
  openModals: new Set<ModalType>(),
  purchaseDetails: null,

  openModal: (modal, data) => {
    set((state) => {
      const newOpenModals = new Set(state.openModals);

      for (const group of EXCLUSIVE_MODAL_GROUPS) {
        if (group.includes(modal)) {
          for (const m of group) {
            if (m !== modal) newOpenModals.delete(m);
          }
        }
      }

      newOpenModals.add(modal);
      return {
        openModals: newOpenModals,
        purchaseDetails: data?.purchaseDetails ?? state.purchaseDetails,
      };
    });
  },

  closeModal: (modal) => {
    set((state) => {
      const newOpenModals = new Set(state.openModals);
      newOpenModals.delete(modal);
      return { openModals: newOpenModals };
    });
  },

  closeAll: () => {
    set({ openModals: new Set() });
  },

  isOpen: (modal) => {
    return get().openModals.has(modal);
  },
}));
