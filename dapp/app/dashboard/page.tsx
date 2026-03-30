"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { formatEther } from "viem";
import { useModalStore } from "@/store";
import { useWallet } from "@/hooks/useWallet";
import { useUserData } from "@/hooks/useUserData";
import { useDotPrice } from "@/hooks/useDotPrice";
import {
  useClaimContributorReward,
  usePrincipalClaimable,
  usePremiumClaimable,
  useInviterRewardClaimable,
  useClaim,
} from "@/hooks/useContract";
import { useLeaderboard } from "@/hooks/useLeaderboard";
import { calculateUserRank } from "@/hooks/useUserRank";
import { TransactionHistoryList } from "@/components/dashboard/TransactionHistoryList";
import { invalidateQueries } from "@/lib/graphql/cacheInvalidation";
import { copyToClipboard } from "@/lib/clipboard";
import { buildReferralLink } from "@/hooks/useReferral";
import { useInvitationData } from "@/hooks/useInvitationData";
import { useRewardSummary } from "@/hooks/useRewardSummary";
import { formatPAS, shortAddr as formatShortAddr } from "@/lib/format";
import { useOwnerSnapshot } from "@/hooks/useOwnerSnapshot";

export default function DashboardPage() {
  const { address, isConnected, tokenSymbol, blockExplorerUrl } = useWallet();
  const { stats } = useUserData();
  const {
    pixelCount: snapshotPixelCount,
    totalPrice: snapshotTotalPrice,
    fetching: snapshotFetching,
  } = useOwnerSnapshot(address);
  const { price: dotPrice } = useDotPrice();
  const { openModal } = useModalStore();
  const {
    claimContributorReward,
    isPending: isClaimingRewards,
    isSuccess: isClaimRewardsSuccess,
    reset: resetClaimRewards,
  } = useClaimContributorReward();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Earnings claimable (three separate on-chain queries)
  const addr = address as `0x${string}` | undefined;
  const { data: principalClaimableRaw } = usePrincipalClaimable(addr);
  const { data: premiumClaimableRaw } = usePremiumClaimable(addr);
  const { data: inviterClaimableRaw } = useInviterRewardClaimable(addr);
  const earningsClaimable =
    ((principalClaimableRaw as bigint) ?? 0n) +
    ((premiumClaimableRaw as bigint) ?? 0n) +
    ((inviterClaimableRaw as bigint) ?? 0n);
  const {
    claim: claimEarnings,
    isPending: isEarningsPending,
    isConfirming: isEarningsConfirming,
    isSuccess: isEarningsSuccess,
    reset: resetEarnings,
  } = useClaim();

  useEffect(() => {
    if (!isEarningsSuccess) return;
    invalidateQueries("claimable");
    invalidateQueries("user");
    const t = setTimeout(() => resetEarnings(), 10000);
    return () => clearTimeout(t);
  }, [isEarningsSuccess, resetEarnings]);

  useEffect(() => {
    if (!isClaimRewardsSuccess) return;
    invalidateQueries("user");
    const t = setTimeout(() => resetClaimRewards(), 10000);
    return () => clearTimeout(t);
  }, [isClaimRewardsSuccess, resetClaimRewards]);

  useInvitationData(address);

  // Reward summary from BFF
  const { rewardSummary } = useRewardSummary(address);

  // Leaderboard for rank calculation
  const { entries: allEntries } = useLeaderboard({
    sortBy: "points",
    pageSize: 100,
  });
  const userRank = useMemo(
    () => calculateUserRank(address, allEntries),
    [address, allEntries],
  );
  const totalUsers = allEntries.length;
  const rankPercentile =
    userRank && totalUsers > 0
      ? Math.round((userRank.rank / totalUsers) * 100)
      : null;

  const handleCopy = async (text: string, key: string) => {
    await copyToClipboard(text);
    setCopiedKey(key);
    clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedKey(null), 2000);
  };

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const shortAddr = address ? formatShortAddr(address) : "";

  // Background data refresh every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      invalidateQueries("user");
      invalidateQueries("transactions");
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  // Format helpers
  const fmtPAS = (v: bigint) => formatPAS(v);
  const fmtUSD = (v: bigint) =>
    dotPrice ? `≈ $${(parseFloat(formatEther(v)) * dotPrice).toFixed(2)}` : "";

  return (
    <div className="flex-1 min-h-0 p-6 md:p-10 max-w-7xl mx-auto w-full relative overflow-y-auto">
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none -z-10"></div>

      {/* ─── Header / Profile ─── */}
      <section className="mb-8 bg-surface-light dark:bg-surface-dark border-4 border-black dark:border-white shadow-pixel p-6 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <div className="w-24 h-24 bg-gradient-to-br from-primary to-purple-600 border-4 border-black dark:border-white shadow-pixel overflow-hidden relative">
            <div className="absolute inset-0 grid grid-cols-8 grid-rows-8">
              <div className="col-start-3 col-end-7 row-start-3 row-end-4 bg-white/20"></div>
              <div className="col-start-3 col-end-4 row-start-4 row-end-5 bg-black"></div>
              <div className="col-start-6 col-end-7 row-start-4 row-end-5 bg-black"></div>
              <div className="col-start-3 col-end-7 row-start-6 row-end-7 bg-white"></div>
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-widest mb-1 uppercase">
              PIXEL MASTER
            </h1>
            <div className="flex items-center gap-2 mt-1">
              {isConnected && address ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-green-500"></span>
                  <span className="font-mono text-sm">
                    {copiedKey === "address" ? "Copied!" : shortAddr}
                  </span>
                  <button
                    onClick={() => handleCopy(address, "address")}
                    className={
                      copiedKey === "address"
                        ? "text-green-500"
                        : "text-gray-400 hover:text-primary"
                    }
                    title="Copy address"
                  >
                    <span className="material-icons text-sm">
                      {copiedKey === "address" ? "check" : "content_copy"}
                    </span>
                  </button>
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-gray-400"></span>
                  <span className="text-sm text-gray-500">Not Connected</span>
                </>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-1 w-full md:w-auto">
          <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest ml-1">
            Referral Link
          </label>
          <div className="flex items-stretch gap-3">
            <div className="flex items-stretch gap-0">
              <div className="bg-gray-100 dark:bg-gray-800 border-4 border-black dark:border-gray-600 border-r-0 px-4 flex items-center min-w-[200px] lg:min-w-[300px] overflow-hidden">
                <span className="font-mono text-xs text-gray-600 dark:text-gray-300 truncate">
                  {address ? buildReferralLink(address) : "Connect wallet"}
                </span>
              </div>
              <button
                onClick={() =>
                  address && handleCopy(buildReferralLink(address), "referral")
                }
                className="bg-primary hover:bg-primary-hover text-white px-6 py-2 border-4 border-black shadow-pixel active:shadow-none active:translate-x-[2px] active:translate-y-[2px] transition-all font-bold text-sm uppercase flex items-center gap-2 whitespace-nowrap"
              >
                {copiedKey === "referral" ? "COPIED!" : "COPY"}{" "}
                <span className="material-icons text-sm">
                  {copiedKey === "referral" ? "check" : "content_copy"}
                </span>
              </button>
            </div>
            <button
              onClick={() => openModal("invite")}
              className="bg-yellow-400 hover:bg-yellow-500 text-black px-4 py-2 border-4 border-black shadow-pixel active:shadow-none active:translate-x-[2px] active:translate-y-[2px] transition-all font-bold text-sm uppercase flex items-center gap-2 whitespace-nowrap"
            >
              VIEW STATS{" "}
              <span className="material-icons text-sm">bar_chart</span>
            </button>
          </div>
        </div>
      </section>

      {/* ─── Stats Grid (3 columns as per design) ─── */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
        {/* Total Points */}
        <div className="bg-white dark:bg-gray-900 border-4 border-black dark:border-white shadow-pixel p-6 flex flex-col items-center justify-center text-center relative overflow-hidden">
          <div className="absolute -right-8 -top-8 text-gray-300 dark:text-gray-700 pointer-events-none opacity-20">
            <span className="material-icons text-[140px]">star</span>
          </div>
          <h3 className="text-gray-500 dark:text-gray-400 uppercase text-[10px] font-bold mb-3 tracking-widest relative z-10">
            MY CONTRIBUTOR POINTS
          </h3>
          <span className="text-4xl font-bold font-numbers tracking-tight text-primary relative z-10">
            {Number(stats.totalPoints).toLocaleString()}
          </span>
        </div>

        {/* Point Global Rank */}
        <div className="bg-white dark:bg-gray-900 border-4 border-black dark:border-white shadow-pixel p-6 flex flex-col items-center justify-center text-center relative overflow-hidden">
          <div className="absolute -right-8 -top-8 text-gray-300 dark:text-gray-700 pointer-events-none opacity-20">
            <span className="material-icons text-[140px]">leaderboard</span>
          </div>
          <h3 className="text-gray-500 dark:text-gray-400 uppercase text-[10px] font-bold mb-3 tracking-widest relative z-10">
            Point Global Rank
          </h3>
          <span className="text-4xl font-bold font-numbers tracking-tight text-gray-900 dark:text-gray-100 relative z-10">
            {userRank ? `#${userRank.rank}` : "--"}
          </span>
          {rankPercentile !== null && (
            <span className="text-sm text-gray-500 relative z-10 mt-1 font-numbers">
              Top {rankPercentile}%
            </span>
          )}
        </div>

        {/* Pixels Owned */}
        <div className="bg-white dark:bg-gray-900 border-4 border-black dark:border-white shadow-pixel p-6 flex flex-col items-center justify-center text-center relative overflow-hidden">
          <div className="absolute -right-8 -top-8 text-gray-300 dark:text-gray-700 pointer-events-none opacity-20">
            <span className="material-icons text-[140px]">grid_on</span>
          </div>
          <h3 className="text-gray-500 dark:text-gray-400 uppercase text-[10px] font-bold mb-3 tracking-widest relative z-10">
            Pixels Owned
          </h3>
          <span className="text-4xl font-bold font-numbers tracking-tight text-gray-900 dark:text-gray-100 relative z-10">
            {snapshotFetching ? "..." : snapshotPixelCount.toLocaleString()}
          </span>
          <span className="text-sm text-primary font-medium relative z-10 mt-1 font-numbers">
            Value:{" "}
            {snapshotFetching
              ? "..."
              : parseFloat(formatEther(snapshotTotalPrice)).toFixed(1)}{" "}
            {tokenSymbol}
          </span>
        </div>
      </section>

      {/* ─── Rewards Center ─── */}
      <section className="mb-8">
        <div className="bg-surface-light dark:bg-surface-dark border-4 border-black dark:border-white shadow-pixel p-6">
          {/* Title */}
          <div className="flex items-center gap-3 mb-6">
            <span className="material-icons text-yellow-500 text-3xl">
              emoji_events
            </span>
            <h2 className="text-2xl font-bold uppercase tracking-widest">
              Rewards Center
            </h2>
          </div>

          {/* Total Income + Profit */}
          <div className="border-4 border-black dark:border-white p-5 mb-6">
            {(() => {
              const totalIncome =
                rewardSummary.premiumTotal +
                rewardSummary.referralTotal +
                rewardSummary.salesTotal +
                rewardSummary.contributorClaimed +
                stats.pendingRewards;
              const profit = totalIncome - rewardSummary.salesTotal;
              return (
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs text-gray-500 uppercase tracking-wider font-bold mb-1">
                      Total Income
                    </div>
                    <div className="text-xs text-gray-400">
                      All-time cumulative income
                    </div>
                  </div>
                  <div className="flex items-end gap-6">
                    <div className="text-right">
                      <div className="text-4xl font-bold font-numbers leading-none">
                        {fmtPAS(totalIncome)} {tokenSymbol}
                      </div>
                      {dotPrice && (
                        <div className="text-base text-gray-400 font-numbers mt-1">
                          {fmtUSD(totalIncome)}
                        </div>
                      )}
                    </div>
                    <div className="text-right border-l border-gray-200 dark:border-gray-700 pl-6 flex flex-col items-end justify-center self-stretch">
                      <div className="text-[10px] text-gray-400 uppercase tracking-wider font-bold mb-1">
                        Profit
                      </div>
                      <div className="text-2xl font-bold font-numbers text-green-600">
                        +{fmtPAS(profit)} {tokenSymbol}
                      </div>
                      {dotPrice && (
                        <div className="text-sm text-gray-400 font-numbers mt-0.5">
                          {fmtUSD(profit)}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Two grouped sections: Earnings (2/3) | Points (1/3) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* ─── Earnings Group (spans 2 columns) ─── */}
            <div className="md:col-span-2 border-2 border-gray-200 dark:border-gray-700 rounded p-4 flex flex-col">
              {/* Pixel Sales + Referral Rewards */}
              <div className="grid grid-cols-3 mb-4">
                <div className="col-span-2 pr-4">
                  <div className="flex items-center gap-1.5 mb-3">
                    <span className="material-icons text-green-600 text-sm">
                      storefront
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider">
                      Pixel Sales
                    </span>
                  </div>
                  {/* Earned + Principles side by side */}
                  <div className="grid grid-cols-2 divide-x divide-gray-200 dark:divide-gray-700 border-t border-gray-200 dark:border-gray-700 pt-3">
                    {/* Earned */}
                    <div className="pr-4">
                      <div className="text-[10px] font-bold uppercase tracking-wider mb-2">Earned</div>
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-baseline">
                          <span className="text-[10px] text-gray-400 uppercase">Total</span>
                          <span className="text-sm font-bold font-numbers">{fmtPAS(rewardSummary.premiumTotal)} {tokenSymbol}</span>
                        </div>
                        <div className="flex justify-between items-baseline">
                          <span className="text-[10px] text-gray-400 uppercase">Claimed</span>
                          <span className="text-sm font-bold font-numbers">{fmtPAS(rewardSummary.premiumClaimed)} {tokenSymbol}</span>
                        </div>
                      </div>
                    </div>
                    {/* Principles */}
                    <div className="pl-4">
                      <div className="text-[10px] font-bold uppercase tracking-wider mb-2">Principles</div>
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-baseline">
                          <span className="text-[10px] text-gray-400 uppercase">Total</span>
                          <span className="text-sm font-bold font-numbers">{fmtPAS(rewardSummary.salesTotal)} {tokenSymbol}</span>
                        </div>
                        <div className="flex justify-between items-baseline">
                          <span className="text-[10px] text-gray-400 uppercase">Claimed</span>
                          <span className="text-sm font-bold font-numbers">{fmtPAS(rewardSummary.salesClaimed)} {tokenSymbol}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Referral Rewards */}
                <div className="border-l border-gray-200 dark:border-gray-700 pl-4">
                  <div className="flex items-center gap-1.5 mb-3">
                    <span className="material-icons text-blue-500 text-sm">
                      group_add
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider">
                      Referral Rewards
                    </span>
                  </div>
                  <div className="border-t border-gray-200 dark:border-gray-700 pt-3">
                    <div className="text-[10px] font-bold uppercase tracking-wider mb-2 invisible">Placeholder</div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-baseline">
                        <span className="text-[10px] text-gray-400 uppercase">Total</span>
                        <span className="text-sm font-bold font-numbers">{fmtPAS(rewardSummary.referralTotal)} {tokenSymbol}</span>
                      </div>
                      <div className="flex justify-between items-baseline">
                        <span className="text-[10px] text-gray-400 uppercase">Claimed</span>
                        <span className="text-sm font-bold font-numbers">{fmtPAS(rewardSummary.referralClaimed)} {tokenSymbol}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Claim Earnings — inline with claimable amount */}
              <div className="border-t border-gray-200 dark:border-gray-700 mt-auto pt-4 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                      Claimable
                    </span>
                    <span className="text-xl font-bold font-numbers">
                      {fmtPAS(earningsClaimable)} {tokenSymbol}
                    </span>
                  </div>
                  <div className="text-[10px] text-gray-400 mt-0.5">Earned + Referral + Principles</div>
                </div>
                {(() => {
                  const isBusy = isEarningsPending || isEarningsConfirming;
                  const disabled =
                    !address ||
                    earningsClaimable <= 0n ||
                    isBusy ||
                    isEarningsSuccess;
                  const label = isBusy
                    ? "CLAIMING..."
                    : isEarningsSuccess
                      ? "DONE"
                      : "CLAIM";
                  return (
                    <button
                      onClick={() =>
                        !disabled && claimEarnings(earningsClaimable)
                      }
                      disabled={disabled}
                      className={`px-5 py-2.5 border-2 border-black dark:border-white font-bold uppercase text-xs tracking-widest transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0
                        ${
                          !disabled
                            ? "bg-pink-600 hover:bg-pink-700 text-white shadow-pixel active:shadow-none active:translate-y-[1px]"
                            : isEarningsSuccess
                              ? "bg-green-600 text-white border-green-700"
                              : "bg-gray-200 dark:bg-gray-800 text-gray-400 cursor-not-allowed"
                        }`}
                    >
                      {label}
                    </button>
                  );
                })()}
              </div>
            </div>

            {/* ─── Points Group (spans 1 column) ─── */}
            <div className="border-2 border-gray-200 dark:border-gray-700 rounded p-4 flex flex-col">
              {/* Contributor Points Rewards */}
              <div className="mb-4">
                <div className="flex items-center gap-1.5 mb-3">
                  <span className="material-icons text-pink-600 text-sm">
                    star
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider">
                    Contributor Points Rewards
                  </span>
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between items-baseline">
                    <span className="text-[10px] text-gray-400 uppercase">
                      Total
                    </span>
                    <span className="text-sm font-bold font-numbers">
                      {fmtPAS(
                        rewardSummary.contributorClaimed + stats.pendingRewards,
                      )}{" "}
                      {tokenSymbol}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline">
                    <span className="text-[10px] text-gray-400 uppercase">
                      Claimed
                    </span>
                    <span className="text-sm font-bold font-numbers">
                      {fmtPAS(rewardSummary.contributorClaimed)} {tokenSymbol}
                    </span>
                  </div>
                </div>
              </div>

              {/* Claim Points Reward — inline with claimable amount */}
              <div className="border-t border-gray-200 dark:border-gray-700 mt-auto pt-4 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                      Claimable
                    </span>
                    <span className="text-xl font-bold font-numbers">
                      {fmtPAS(stats.pendingRewards)} {tokenSymbol}
                    </span>
                  </div>
                  <div className="text-[10px] text-gray-400 mt-0.5">
                    Period snapshot share
                  </div>
                </div>
                {(() => {
                  const disabled =
                    !address ||
                    stats.pendingRewards <= 0n ||
                    isClaimingRewards ||
                    isClaimRewardsSuccess;
                  const label = isClaimingRewards
                    ? "CLAIMING..."
                    : isClaimRewardsSuccess
                      ? "DONE"
                      : "CLAIM";
                  return (
                    <button
                      onClick={() => !disabled && claimContributorReward()}
                      disabled={disabled}
                      className={`px-5 py-2.5 border-2 border-black dark:border-white font-bold uppercase text-xs tracking-widest transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0
                        ${
                          !disabled
                            ? "bg-pink-600 hover:bg-pink-700 text-white shadow-pixel active:shadow-none active:translate-y-[1px]"
                            : isClaimRewardsSuccess
                              ? "bg-green-600 text-white border-green-700"
                              : "bg-gray-200 dark:bg-gray-800 text-gray-400 cursor-not-allowed"
                        }`}
                    >
                      {label}
                    </button>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Transaction History ─── */}
      <section className="pb-10">
        <TransactionHistoryList
          userAddress={address}
          tokenSymbol={tokenSymbol}
          blockExplorerUrl={blockExplorerUrl}
        />
      </section>
    </div>
  );
}
