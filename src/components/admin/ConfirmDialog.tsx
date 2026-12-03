import { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Ripple, tap } from '../../interactions';
import { MOTION_DURATION } from '../../motion';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isLoading) {
        onCancel();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, isLoading, onCancel]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.08 : MOTION_DURATION.fast }}
          onClick={() => {
            if (!isLoading) onCancel();
          }}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/55 backdrop-blur-xs p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.92, y: prefersReducedMotion ? 0 : 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.94, y: prefersReducedMotion ? 0 : 8 }}
            transition={
              prefersReducedMotion
                ? { duration: 0.08 }
                : { type: 'spring', stiffness: 380, damping: 26 }
            }
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-cream dark:bg-[#1e1813] border border-brown/15 dark:border-tan/20 p-6 sm:p-7 shadow-earthy space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-brown/12 dark:bg-tan/18 text-brown dark:text-tan flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3
                    id="confirm-dialog-title"
                    className="font-display text-xl font-semibold text-ink dark:text-cream"
                  >
                    {title}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                disabled={isLoading}
                onClick={onCancel}
                aria-label="Close dialog"
                className="w-8 h-8 rounded-full flex items-center justify-center text-ink/60 dark:text-cream/60 hover:bg-brown/10 dark:hover:bg-tan/15 transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-ink/80 dark:text-cream/80 leading-relaxed">
              {description}
            </p>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <Ripple className="inline-flex rounded-full">
                <motion.button
                  type="button"
                  disabled={isLoading}
                  whileTap={isLoading || prefersReducedMotion ? undefined : { scale: 0.96 }}
                  onClick={() => {
                    tap();
                    onCancel();
                  }}
                  className="px-4 py-2 rounded-full text-sm font-semibold border border-brown/20 dark:border-tan/25 text-ink dark:text-cream hover:bg-brown/8 dark:hover:bg-tan/12 transition-colors disabled:opacity-50"
                >
                  {cancelLabel}
                </motion.button>
              </Ripple>
              <Ripple className="inline-flex rounded-full">
                <motion.button
                  type="button"
                  disabled={isLoading}
                  whileTap={isLoading || prefersReducedMotion ? undefined : { scale: 0.96 }}
                  onClick={() => {
                    tap();
                    onConfirm();
                  }}
                  className="px-5 py-2 rounded-full text-sm font-semibold bg-brown text-cream hover:bg-brown-dark transition-colors disabled:opacity-50"
                >
                  {isLoading ? 'Working...' : confirmLabel}
                </motion.button>
              </Ripple>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
