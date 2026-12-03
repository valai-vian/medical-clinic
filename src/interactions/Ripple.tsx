import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { MOTION_DURATION, MOTION_EASE } from '../motion';

export interface RippleInstance {
  id: number;
  x: number;
  y: number;
  size: number;
}

export function useRipple() {
  const prefersReducedMotion = useReducedMotion();
  const [ripples, setRipples] = useState<RippleInstance[]>([]);
  const nextIdRef = useRef(1);
  const timersRef = useRef<Map<number, number>>(new Map());

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const removeRipple = useCallback((id: number) => {
    const timerId = timersRef.current.get(id);
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
      timersRef.current.delete(id);
    }
    setRipples((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const triggerRipple = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (prefersReducedMotion) {
        return;
      }

      const rect = event.currentTarget.getBoundingClientRect();
      const hasCoords = event.clientX !== 0 || event.clientY !== 0;
      const x = hasCoords ? event.clientX - rect.left : rect.width / 2;
      const y = hasCoords ? event.clientY - rect.top : rect.height / 2;
      const size = Math.max(rect.width, rect.height, 44) * 2.2;

      const id = nextIdRef.current;
      nextIdRef.current += 1;

      setRipples((prev) => [...prev.slice(-4), { id, x, y, size }]);

      const safetyTimer = window.setTimeout(() => {
        removeRipple(id);
      }, MOTION_DURATION.ripple * 1000 + 120);
      timersRef.current.set(id, safetyTimer);
    },
    [prefersReducedMotion, removeRipple],
  );

  return {
    ripples,
    triggerRipple,
    removeRipple,
    onPointerDown: triggerRipple,
  };
}

export function RippleOverlay({
  ripples,
  onComplete,
}: {
  ripples: RippleInstance[];
  onComplete: (id: number) => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  if (prefersReducedMotion || ripples.length === 0) {
    return null;
  }

  return (
    <span
      aria-hidden="true"
      className="interaction-ripple pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
    >
      <AnimatePresence>
        {ripples.map((ripple) => (
          <motion.span
            key={ripple.id}
            initial={{ scale: 0, opacity: 0.6 }}
            animate={{ scale: 1, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: MOTION_DURATION.ripple, ease: MOTION_EASE }}
            onAnimationComplete={() => onComplete(ripple.id)}
            style={{
              left: ripple.x - ripple.size / 2,
              top: ripple.y - ripple.size / 2,
              width: ripple.size,
              height: ripple.size,
              willChange: 'transform, opacity',
            }}
            className="absolute rounded-full bg-tan/45 pointer-events-none"
          />
        ))}
      </AnimatePresence>
    </span>
  );
}

export interface RippleProps {
  children: ReactNode;
  className?: string;
}

export function Ripple({ children, className = '' }: RippleProps) {
  const { ripples, triggerRipple, removeRipple } = useRipple();

  return (
    <div
      onPointerDown={triggerRipple}
      className={`relative overflow-hidden ${className}`}
    >
      {children}
      <RippleOverlay ripples={ripples} onComplete={removeRipple} />
    </div>
  );
}
