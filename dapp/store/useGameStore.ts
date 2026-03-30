'use client';

import { create } from 'zustand';

interface GameStore {
  // Countdown state (locally decremented)
  roundTimeLeft: number;
  snapshotTimeLeft: number;

  // Round selection (null = follow live round)
  selectedRoundId: bigint | null;

  // Actions
  setCountdowns: (roundTime: number, snapshotTime: number) => void;
  setSelectedRoundId: (id: bigint | null) => void;
  tick: () => void;

  // Timer management
  startTimer: () => void;
  stopTimer: () => void;
}

let tickTimer: ReturnType<typeof setInterval> | null = null;

export const useGameStore = create<GameStore>((set) => ({
  roundTimeLeft: -1,
  snapshotTimeLeft: -1,
  selectedRoundId: null,

  setCountdowns: (roundTime, snapshotTime) => {
    set({ roundTimeLeft: roundTime, snapshotTimeLeft: snapshotTime });
  },

  setSelectedRoundId: (id) => {
    set({ selectedRoundId: id });
  },

  tick: () => {
    set((state) => ({
      roundTimeLeft: state.roundTimeLeft > 0 ? state.roundTimeLeft - 1 : state.roundTimeLeft,
      snapshotTimeLeft: state.snapshotTimeLeft > 0 ? state.snapshotTimeLeft - 1 : state.snapshotTimeLeft,
    }));
  },

  startTimer: () => {
    if (tickTimer) clearInterval(tickTimer);
    tickTimer = setInterval(() => {
      useGameStore.getState().tick();
    }, 1000);
  },

  stopTimer: () => {
    if (tickTimer) {
      clearInterval(tickTimer);
      tickTimer = null;
    }
  },
}));
