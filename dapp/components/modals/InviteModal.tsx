'use client';

import { useState, useRef, useEffect } from 'react';
import { useModalStore } from '@/store';
import { useWallet } from '@/hooks/useWallet';
import { buildReferralLink } from '@/hooks/useReferral';
import { useInvitationData } from '@/hooks/useInvitationData';
import { formatPAS, shortAddr } from '@/lib/format';
import { formatEther } from 'viem';
import { copyToClipboard } from '@/lib/clipboard';

export function InviteModal() {
  const { closeModal } = useModalStore();
  const { address } = useWallet();
  const { totalEarned, referrals, isLoading: inviteLoading } = useInvitationData(address);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const handleCopy = () => {
    if (!address) return;
    copyToClipboard(buildReferralLink(address));
    setCopied(true);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" role="dialog" aria-modal="true" aria-label="Invitation Details">
      <div className="bg-surface-light dark:bg-surface-dark border-4 border-black w-[600px] max-w-[95%] shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] relative flex flex-col animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-primary px-4 py-3 font-display font-bold text-lg uppercase tracking-widest flex justify-between items-center border-b-4 border-black">
          <div className="flex items-center gap-2 text-white drop-shadow-md">
            <span className="material-icons">groups</span>
            <span>Invitation Details</span>
          </div>
          <button
            onClick={() => closeModal('invite')}
            className="text-white hover:text-black transition-colors"
            aria-label="Close dialog"
          >
            <span className="material-icons font-bold text-xl">close</span>
          </button>
        </div>

        <div className="p-6 bg-white dark:bg-surface-dark">
          {/* Stats Boxes — same layout as before, with real data */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {/* Total Invited */}
            <div className="relative border-4 border-black dark:border-white p-4 flex flex-col items-center justify-center h-28 shadow-[4px_4px_0_0_rgba(0,0,0,0.1)]">
              <div className="absolute -top-[4px] -right-[4px] bg-white dark:bg-gray-800 border-l-4 border-b-4 border-black dark:border-white p-1">
                <span className="material-icons text-black dark:text-white">person_add</span>
              </div>
              <span className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1">Total Invited</span>
              <span className="text-3xl font-bold font-numbers text-primary">{inviteLoading ? '...' : referrals.length}</span>
            </div>
            {/* Total Rewards Earned */}
            <div className="relative border-4 border-black dark:border-white p-4 flex flex-col items-center justify-center h-28 shadow-[4px_4px_0_0_rgba(0,0,0,0.1)]">
              <div className="absolute -top-[4px] -right-[4px] bg-white dark:bg-gray-800 border-l-4 border-b-4 border-black dark:border-white p-1">
                <span className="material-icons text-black dark:text-white">redeem</span>
              </div>
              <span className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1">Total Rewards Earned</span>
              <span className="text-3xl font-bold font-numbers text-primary">
                {inviteLoading ? '...' : formatPAS(totalEarned)}
              </span>
              <span className="text-xs text-gray-400 font-bold">PAS</span>
            </div>
          </div>

          {/* Referral List */}
          <div className="border-4 border-black dark:border-white bg-gray-50 dark:bg-gray-900">
            <div className="bg-black dark:bg-gray-800 px-4 py-2 flex justify-between items-center">
              <span className="text-xs font-bold text-white uppercase tracking-widest">Referral List</span>
              {referrals.length > 3 && (
                <span className="text-[10px] text-gray-400 uppercase tracking-wider">Scroll for more</span>
              )}
            </div>
            {referrals.length > 0 ? (
              <div className="max-h-[240px] overflow-y-auto divide-y divide-dashed divide-gray-200 dark:divide-gray-700">
                {referrals.map((ref) => (
                  <div key={ref.address} className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 border-2 border-gray-300 dark:border-gray-600 flex items-center justify-center">
                        <span className="material-icons text-gray-400 text-sm">person</span>
                      </div>
                      <div>
                        <div className="font-bold text-sm font-mono">{shortAddr(ref.address)}</div>
                        <div className="text-[10px] text-gray-400 uppercase">
                          Joined: {new Date(ref.joinedAt * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold font-numbers text-primary">
                        +{parseFloat(formatEther(ref.totalInviterReward)).toFixed(4)} PAS
                      </div>
                      <div className="text-[10px] text-gray-400 uppercase">Reward</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-20 text-gray-400">
                <span className="text-sm">No referrals yet</span>
              </div>
            )}
          </div>

          {/* Your Referral Link — unchanged */}
          {address && (
            <div className="mt-4 border-4 border-primary/30 p-4 bg-primary/5">
              <div className="flex items-center gap-2 mb-2">
                <span className="material-icons text-primary text-sm">share</span>
                <span className="text-xs font-bold text-primary uppercase tracking-widest">Your Referral Link</span>
              </div>
              <div className="flex items-stretch gap-2">
                <div className="flex-1 bg-white dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-600 px-3 py-2 font-mono text-xs truncate flex items-center">
                  {buildReferralLink(address)}
                </div>
                <button
                  onClick={handleCopy}
                  className={`text-white px-4 border-2 border-black font-bold text-xs uppercase transition-colors ${
                    copied ? 'bg-green-500' : 'bg-primary hover:bg-primary-hover'
                  }`}
                >
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
