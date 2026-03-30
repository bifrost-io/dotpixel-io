'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useModalStore } from '@/store';
import { useWallet } from '@/hooks/useWallet';
import { useRegister, useIsRegistered } from '@/hooks/useContract';
import { useReferralStorage, validateAddress } from '@/hooks/useReferral';

export function RegisterModal() {
  const { closeModal } = useModalStore();
  const { address } = useWallet();
  const { getReferrer, clearReferrer } = useReferralStorage();

  // Contract hooks
  const { register, isPending, isConfirming, isSuccess, error, reset } = useRegister();
  const { data: isAlreadyRegistered, refetch: refetchRegistration } = useIsRegistered(address as `0x${string}` | undefined);

  // Local state
  const [inviterAddress, setInviterAddress] = useState(() => getReferrer() || '');
  const [showSuccess, setShowSuccess] = useState(false);

  // Derive inviter validation error (no extra render cycle)
  const inviterError = useMemo(() => {
    if (inviterAddress === '') return '';
    if (!validateAddress(inviterAddress).valid) return 'Invalid address format';
    if (address && inviterAddress.toLowerCase() === address.toLowerCase()) return 'Cannot invite yourself';
    return '';
  }, [inviterAddress, address]);

  // Handle registration success
  useEffect(() => {
    if (isSuccess) {
      clearReferrer();
      setShowSuccess(true);
      // Refetch registration status so other components update
      refetchRegistration();
      // Close after brief success feedback
      const timer = setTimeout(() => {
        reset();
        closeModal('register');
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [isSuccess, clearReferrer, refetchRegistration, reset, closeModal]);

  // Handle case where user is already registered (e.g. registered in another tab)
  useEffect(() => {
    if (isAlreadyRegistered && !isSuccess) {
      clearReferrer();
      closeModal('register');
    }
  }, [isAlreadyRegistered, isSuccess, clearReferrer, closeModal]);

  // Close modal if wallet disconnects
  useEffect(() => {
    if (!address) {
      closeModal('register');
    }
  }, [address, closeModal]);

  const handleRegister = useCallback(() => {
    if (isPending || isConfirming) return;

    const inviter = inviterAddress.trim();
    let normalizedInviter: `0x${string}` = '0x0000000000000000000000000000000000000000';

    if (inviter) {
      const { valid, normalized } = validateAddress(inviter);
      if (!valid || !normalized) return;
      normalizedInviter = normalized as `0x${string}`;
    }

    register(normalizedInviter);
  }, [inviterAddress, isPending, isConfirming, register]);

  // Close on ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isPending && !isConfirming) {
        closeModal('register');
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isPending, isConfirming, closeModal]);

  const isSubmitDisabled = isPending || isConfirming || showSuccess || (inviterAddress !== '' && inviterError !== '');
  const displayAddress = address ? `${address.toLowerCase().slice(0, 6)}...${address.toLowerCase().slice(-4)}` : '';

  // Derive user-friendly error message
  const errorMessage = useMemo(() => {
    if (!error) return null;
    const msg = error.message || '';
    if (msg.includes('User rejected') || msg.includes('user rejected')) {
      return 'Transaction cancelled by user';
    }
    if (msg.includes('insufficient funds') || msg.includes('insufficient balance')) {
      return 'Insufficient balance for gas fee';
    }
    if (msg.includes('already registered') || msg.includes('Already registered')) {
      return 'This address is already registered';
    }
    return 'Registration failed. Please try again.';
  }, [error]);

  const isAlreadyRegisteredError = errorMessage === 'This address is already registered';

  // When error indicates already registered, refetch and close
  useEffect(() => {
    if (isAlreadyRegisteredError) {
      refetchRegistration();
    }
  }, [isAlreadyRegisteredError, refetchRegistration]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isPending && !isConfirming) {
          closeModal('register');
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Register"
    >
      <div className="w-full max-w-md bg-white dark:bg-surface-dark border-4 border-black dark:border-white shadow-[8px_8px_0_0_rgba(0,0,0,1)] dark:shadow-[8px_8px_0_0_rgba(255,255,255,0.2)] relative transform transition-all">
        {/* Header */}
        <div className="bg-primary p-4 border-b-4 border-black dark:border-white flex justify-between items-center">
          <h2 className="text-white font-display font-bold text-xl tracking-widest uppercase drop-shadow-[2px_2px_0_rgba(0,0,0,0.4)] flex items-center gap-2">
            <span className="material-icons">person_add</span>
            Register
          </h2>
          <button
            onClick={() => !isPending && !isConfirming && closeModal('register')}
            disabled={isPending || isConfirming}
            className="w-8 h-8 bg-white border-2 border-black flex items-center justify-center hover:bg-gray-200 shadow-[2px_2px_0_0_rgba(0,0,0,1)] active:translate-y-[2px] active:shadow-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="material-icons text-black font-bold text-lg">close</span>
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Success State */}
          {showSuccess ? (
            <div className="flex flex-col items-center py-8 gap-4">
              <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 border-4 border-green-500 flex items-center justify-center">
                <span className="material-icons text-green-500 text-3xl">check_circle</span>
              </div>
              <p className="text-lg font-bold text-green-600 dark:text-green-400 uppercase tracking-widest">
                Registration Complete!
              </p>
            </div>
          ) : (
            <>
              {/* Your Address */}
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">
                  Your Address
                </label>
                <div className="bg-gray-100 dark:bg-gray-800 border-4 border-black dark:border-gray-600 px-4 py-3 font-mono text-sm text-gray-700 dark:text-gray-300 flex items-center gap-2">
                  <span className="material-icons text-primary text-sm">account_balance_wallet</span>
                  {displayAddress}
                </div>
              </div>

              {/* Inviter Address */}
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">
                  Inviter Address <span className="text-gray-400 normal-case">(optional)</span>
                </label>
                <input
                  type="text"
                  value={inviterAddress}
                  onChange={(e) => setInviterAddress(e.target.value.trim())}
                  placeholder="0x..."
                  maxLength={42}
                  disabled={isPending || isConfirming}
                  className={`w-full bg-white dark:bg-gray-800 border-4 px-4 py-3 font-mono text-sm focus:outline-none focus:ring-0 transition-colors disabled:opacity-50 ${
                    inviterError
                      ? 'border-red-500 dark:border-red-500 focus:border-red-500'
                      : 'border-black dark:border-gray-600 focus:border-primary'
                  }`}
                />
                {inviterError && (
                  <p className="mt-1 text-xs text-red-500 font-bold flex items-center gap-1">
                    <span className="material-icons text-xs">error</span>
                    {inviterError}
                  </p>
                )}
              </div>

              {/* Info Notice */}
              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-300 dark:border-blue-700">
                <p className="text-xs text-blue-700 dark:text-blue-300 flex items-start gap-2">
                  <span className="material-icons text-sm mt-0.5">info</span>
                  <span>
                    Registration requires a one-time transaction. Your inviter will earn 2.5% of your pixel purchases as bonus rewards — this does not affect your own earnings.
                  </span>
                </p>
              </div>

              {/* Error Message */}
              {errorMessage && (
                <div className="p-3 bg-red-50 dark:bg-red-900/20 border-2 border-red-300 dark:border-red-700">
                  <p className="text-xs text-red-700 dark:text-red-300 font-bold flex items-center gap-1">
                    <span className="material-icons text-sm">error</span>
                    {errorMessage}
                  </p>
                </div>
              )}

              {/* Register Button */}
              <button
                onClick={handleRegister}
                disabled={isSubmitDisabled}
                className={`w-full py-4 border-4 border-black dark:border-white font-bold uppercase text-base tracking-widest transition-all flex items-center justify-center gap-2
                  ${
                    isSubmitDisabled
                      ? 'bg-gray-300 dark:bg-gray-700 text-gray-500 cursor-not-allowed'
                      : 'bg-primary hover:bg-primary-hover text-white shadow-pixel active:shadow-none active:translate-y-[2px] active:translate-x-[2px]'
                  }
                `}
              >
                {isPending ? (
                  <>
                    <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></span>
                    Waiting for wallet...
                  </>
                ) : isConfirming ? (
                  <>
                    <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></span>
                    Confirming on chain...
                  </>
                ) : (
                  <>
                    <span className="material-icons">how_to_reg</span>
                    Register
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
