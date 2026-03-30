'use client';

import { useToastStore } from '@/store/useToastStore';
import type { Toast as ToastData, ToastType } from '@/store/useToastStore';

const ICONS: Record<ToastType, string> = {
  success: 'check_circle',
  error: 'error',
  info: 'info',
  warning: 'warning',
};

const COLORS: Record<ToastType, string> = {
  success: 'border-green-500 bg-green-50 dark:bg-green-900/30',
  error: 'border-red-500 bg-red-50 dark:bg-red-900/30',
  info: 'border-blue-500 bg-blue-50 dark:bg-blue-900/30',
  warning: 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/30',
};

const ICON_COLORS: Record<ToastType, string> = {
  success: 'text-green-500',
  error: 'text-red-500',
  info: 'text-blue-500',
  warning: 'text-yellow-500',
};

function ToastItem({ toast }: { toast: ToastData }) {
  const { removeToast } = useToastStore();

  return (
    <div
      className={`flex items-start gap-3 p-3 border-l-4 ${COLORS[toast.type]} border-2 border-black dark:border-white shadow-pixel animate-in slide-in-from-right duration-300 min-w-[300px] max-w-[400px]`}
    >
      <span className={`material-icons ${ICON_COLORS[toast.type]} text-lg shrink-0 mt-0.5`}>
        {ICONS[toast.type]}
      </span>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-sm text-gray-900 dark:text-white">{toast.title}</p>
        {toast.message && (
          <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5">{toast.message}</p>
        )}
        {toast.txHash && (
          <p className="text-xs text-gray-400 mt-1 font-mono truncate">
            tx: {toast.txHash.slice(0, 10)}...{toast.txHash.slice(-6)}
          </p>
        )}
      </div>
      <button
        onClick={() => removeToast(toast.id)}
        className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 shrink-0"
      >
        <span className="material-icons text-sm">close</span>
      </button>
    </div>
  );
}

export function ToastContainer() {
  const { toasts } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[200] flex flex-col gap-2">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </div>
  );
}
