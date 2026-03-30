'use client';

import { useEffect, useRef } from 'react';
import { Portal } from '@/components/Portal';

interface RoundSwitchConfirmModalProps {
  pendingCount: number;
  targetRound: bigint;
  onConfirm: () => void;
  onCancel: () => void;
}

export function RoundSwitchConfirmModal({
  pendingCount,
  targetRound,
  onConfirm,
  onCancel,
}: RoundSwitchConfirmModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  // Auto-focus + Escape to close + focus trap
  useEffect(() => {
    cancelRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onCancel]);

  return (
    <Portal>
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="round-switch-title"
        className="bg-surface-light dark:bg-surface-dark border-4 border-black w-[340px] shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] relative flex flex-col"
      >
        <div className="bg-amber-500 px-4 py-2 font-display font-bold text-sm uppercase tracking-widest flex justify-between items-center border-b-4 border-black text-black">
          <span id="round-switch-title">Switch Round?</span>
          <button onClick={onCancel} className="hover:text-white transition-colors" aria-label="Close">
            <span className="material-icons font-bold text-sm">close</span>
          </button>
        </div>
        <div className="p-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-3">
            <span className="material-icons text-amber-500 text-2xl">warning</span>
          </div>
          <p className="text-sm font-bold mb-2 text-gray-700 dark:text-gray-200">
            You have <span className="text-[#E6007A] font-numbers">{pendingCount}</span> unsaved pixels.
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
            Switching to Round #{targetRound.toString()} will discard your unsaved changes.
          </p>
          <div className="flex gap-2">
            <button
              ref={cancelRef}
              onClick={onCancel}
              className="flex-1 py-2 border-2 border-black dark:border-white font-bold text-xs uppercase hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6007A]"
            >
              Keep Painting
            </button>
            <button
              onClick={onConfirm}
              className="flex-1 py-2 bg-amber-500 hover:bg-amber-600 text-black border-2 border-black font-bold text-xs uppercase shadow-pixel active:translate-y-[2px] active:shadow-none transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6007A]"
            >
              Switch Round
            </button>
          </div>
        </div>
      </div>
    </div>
    </Portal>
  );
}
