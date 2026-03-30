'use client';

import { useState } from 'react';
import { formatEther } from 'viem';
import {
  useTransactionHistory,
  type TransactionEntry,
} from '@/hooks/useTransactionHistory';

interface TransactionHistoryListProps {
  userAddress?: string;
  tokenSymbol: string;
  blockExplorerUrl: string;
}

const getLabel = (tx: TransactionEntry) => {
  const suffix = tx.pixelCount > 1 ? 's' : '';
  const action = tx.type === 'buy' ? 'Buy' : 'Sale';
  return <>{action} <span className="font-bold">{tx.pixelCount}</span> Pixel{suffix}</>;
};

const getAmount = (tx: TransactionEntry, tokenSymbol: string) => {
  const sign = tx.type === 'buy' ? '-' : '+';
  return `${sign}${parseFloat(formatEther(tx.totalValue)).toFixed(5)} ${tokenSymbol}`;
};

const getIcon = (tx: TransactionEntry) => {
  return tx.type === 'buy' ? 'arrow_upward' : 'swap_horiz';
};

const getColor = (tx: TransactionEntry) => {
  return tx.type === 'buy' ? 'text-red-500' : 'text-green-500';
};

const formatTimestamp = (ts: string) => {
  return new Date(Number(ts) * 1000).toLocaleString();
};

export function TransactionHistoryList({
  userAddress,
  tokenSymbol,
  blockExplorerUrl,
}: TransactionHistoryListProps) {
  const [copiedHash, setCopiedHash] = useState<string | null>(null);

  const { transactions, fetching } = useTransactionHistory(userAddress);

  const handleCopyHash = (hash: string) => {
    navigator.clipboard.writeText(hash);
    setCopiedHash(hash);
    setTimeout(() => setCopiedHash(null), 2000);
  };

  return (
    <div className="bg-surface-light dark:bg-surface-dark border-4 border-black dark:border-white shadow-pixel flex flex-col min-h-[500px]">
      {/* Header */}
      <div className="p-4 border-b-4 border-black dark:border-gray-700 bg-gray-100 dark:bg-gray-800">
        <div className="flex justify-between items-center">
          <h3 className="font-bold flex items-center gap-2 text-lg">
            <span className="material-icons text-primary">history</span>
            Transaction History
          </h3>
          {userAddress && (
            <a
              href={`${blockExplorerUrl}/address/${userAddress}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-primary hover:underline flex items-center gap-1 font-bold uppercase"
            >
              View All on Explorer
              <span className="material-icons text-sm">open_in_new</span>
            </a>
          )}
        </div>
      </div>

      {/* Transaction list */}
      <div className="flex-1 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-gray-500 uppercase bg-gray-50 dark:bg-gray-900 border-b-2 border-gray-200 dark:border-gray-700">
            <tr>
              <th className="px-6 py-3 font-bold">Time</th>
              <th className="px-6 py-3 font-bold">Action</th>
              <th className="px-6 py-3 font-bold">Amount</th>
              <th className="px-6 py-3 font-bold">Tx Hash</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {fetching && transactions.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-12 text-center text-gray-400">
                  <div className="flex flex-col items-center gap-3">
                    <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
                    <span>Loading transactions...</span>
                  </div>
                </td>
              </tr>
            ) : transactions.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-12 text-center text-gray-400">
                  <span className="material-icons text-4xl mb-2 block">
                    receipt_long
                  </span>
                  No transactions yet. Buy some pixels to get started!
                </td>
              </tr>
            ) : (
              transactions.map((tx) => (
                <tr
                  key={tx.transactionHash}
                  className="bg-white dark:bg-slate-900 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  <td className="px-6 py-4 font-mono text-xs font-numbers">
                    {formatTimestamp(tx.blockTimestamp)}
                  </td>

                  <td className="px-6 py-4 font-numbers text-xs">
                    <span className="flex items-center gap-2">
                      <span className={`material-icons ${getColor(tx)} text-sm`}>
                        {getIcon(tx)}
                      </span>
                      {getLabel(tx)}
                    </span>
                  </td>

                  <td
                    className={`px-6 py-4 font-bold font-numbers ${
                      tx.type === 'buy'
                        ? 'text-gray-900 dark:text-gray-200'
                        : 'text-green-600'
                    }`}
                  >
                    {getAmount(tx, tokenSymbol)}
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <a
                        href={`${blockExplorerUrl}/tx/${tx.transactionHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-display text-xs text-primary hover:underline"
                      >
                        {tx.transactionHash.slice(0, 10)}...
                      </a>
                      <button
                        onClick={() => handleCopyHash(tx.transactionHash)}
                        className="text-gray-400 hover:text-primary"
                      >
                        <span className="material-icons text-sm">
                          {copiedHash === tx.transactionHash ? 'check' : 'content_copy'}
                        </span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
