import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { tap } from '../../interactions';

type ToastVariant = 'success' | 'error';

interface ToastItem {
  id: string;
  variant: ToastVariant;
  message: string;
}

interface ToastContextValue {
  showSuccess: (message: string) => void;
  showError: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const prefersReducedMotion = useReducedMotion();
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismiss = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const pushToast = useCallback(
    (variant: ToastVariant, message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, variant, message }]);
      const timerId = window.setTimeout(() => {
        dismiss(id);
      }, 4200);
      timersRef.current.set(id, timerId);
    },
    [dismiss],
  );

  const showSuccess = useCallback(
    (message: string) => pushToast('success', message),
    [pushToast],
  );

  const showError = useCallback(
    (message: string) => pushToast('error', message),
    [pushToast],
  );

  const value = useMemo(
    () => ({ showSuccess, showError }),
    [showSuccess, showError],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="fixed top-4 right-4 z-[90] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      >
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              layout
              role={toast.variant === 'error' ? 'alert' : 'status'}
              initial={{ opacity: 0, x: prefersReducedMotion ? 0 : 48, scale: prefersReducedMotion ? 1 : 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: prefersReducedMotion ? 0 : 88, scale: prefersReducedMotion ? 1 : 0.95 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.08 }
                  : { type: 'spring', stiffness: 420, damping: 32 }
              }
              drag="x"
              dragConstraints={{ left: -40, right: 240 }}
              dragElastic={0.4}
              dragSnapToOrigin
              onDragEnd={(_, info) => {
                if (Math.abs(info.offset.x) > 70 || Math.abs(info.velocity.x) > 300) {
                  tap();
                  dismiss(toast.id);
                }
              }}
              className={`pointer-events-auto touch-pan-y cursor-grab active:cursor-grabbing rounded-2xl border px-4 py-3 shadow-earthy backdrop-blur-md flex items-start gap-3 text-sm ${
                toast.variant === 'success'
                  ? 'bg-green-deep/95 text-cream border-green-leaf/40 dark:bg-[#1b3a31]/95 dark:border-tan/25'
                  : 'bg-brown-dark/95 text-cream border-tan/35'
              }`}
            >
              {toast.variant === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-tan shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-tan shrink-0 mt-0.5" />
              )}
              <span className="flex-1 leading-snug">{toast.message}</span>
              <button
                type="button"
                onClick={() => {
                  tap();
                  dismiss(toast.id);
                }}
                aria-label="Dismiss notification"
                className="text-cream/75 hover:text-cream transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
