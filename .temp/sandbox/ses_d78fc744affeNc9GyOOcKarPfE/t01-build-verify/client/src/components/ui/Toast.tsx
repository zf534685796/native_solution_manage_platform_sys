import { useEffect, useState, useCallback } from 'react';

interface ToastState {
  id: number;
  message: string;
  type: 'success' | 'error';
}

let toastIdCounter = 0;

/** 全局 toast 反馈 — 成功/错误轻量提示，自动消失 */
export function useToast() {
  const [toasts, setToasts] = useState<ToastState[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    (message: string, type: 'success' | 'error' = 'success') => {
      const id = ++toastIdCounter;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => dismiss(id), 3000);
    },
    [dismiss],
  );

  return { toasts, show, dismiss };
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastState[];
  onDismiss: (id: number) => void;
}) {
  return (
    <div
      className="fixed bottom-6 right-6 z-50 space-y-2"
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: ToastState;
  onDismiss: (id: number) => void;
}) {
  useEffect(() => {
    // 确保 DOM 挂载后有过渡动画
  }, []);

  const isSuccess = toast.type === 'success';
  return (
    <div
      className={`flex items-center space-x-3 rounded-lg px-4 py-3 shadow-lg transition-all ${
        isSuccess
          ? 'bg-green-600 text-white'
          : 'bg-red-600 text-white'
      }`}
      role="status"
    >
      <svg
        className="h-5 w-5 flex-shrink-0"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
        aria-hidden="true"
      >
        {isSuccess ? (
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M5 13l4 4L19 7"
          />
        ) : (
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6 18L18 6M6 6l12 12"
          />
        )}
      </svg>
      <span className="text-sm font-medium">{toast.message}</span>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        className="ml-2 text-white/80 hover:text-white"
        aria-label="关闭提示"
      >
        ✕
      </button>
    </div>
  );
}
