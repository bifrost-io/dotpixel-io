'use client';

import { useContractEvents } from '@/hooks/useContractEvents';
import { ToastContainer } from '@/components/Toast';

/**
 * Client component that mounts contract event watchers and toast UI.
 * Place inside Web3Provider in the root layout.
 */
export function ContractEventsProvider() {
  useContractEvents();
  return <ToastContainer />;
}
