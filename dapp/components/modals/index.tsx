'use client';

import { useModalStore } from '@/store';
import { WalletModal } from './WalletModal';
import { WalletDetailsModal } from './WalletDetailsModal';
import { SuccessModal } from './SuccessModal';
import { InviteModal } from './InviteModal';
import { ClaimSuccessModal } from './ClaimSuccessModal';
import { RegisterModal } from './RegisterModal';

export function ModalContainer() {
  const { isOpen } = useModalStore();

  return (
    <>
      {isOpen('wallet') && <WalletModal />}
      {isOpen('walletDetails') && <WalletDetailsModal />}
      {isOpen('success') && <SuccessModal />}
      {isOpen('invite') && <InviteModal />}
      {isOpen('claimSuccess') && <ClaimSuccessModal />}
      {isOpen('register') && <RegisterModal />}
    </>
  );
}

// Re-export individual modals for direct imports
export { WalletModal } from './WalletModal';
export { WalletDetailsModal } from './WalletDetailsModal';
export { SuccessModal } from './SuccessModal';
export { InviteModal } from './InviteModal';
export { ClaimSuccessModal } from './ClaimSuccessModal';
export { RegisterModal } from './RegisterModal';
export { BatchProgressModal } from './BatchProgressModal';
