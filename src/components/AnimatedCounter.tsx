import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'motion/react';

interface AnimatedCounterProps {
  target: number;
  suffix?: string;
  label: string;
}

export function AnimatedCounter({ target, suffix = '', label }: AnimatedCounterProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const isInView = useInView(ref, { once: true, margin: '-80px' });
  const prefersReducedMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(0);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (!isInView || hasAnimatedRef.current) {
      return;
    }

    hasAnimatedRef.current = true;

    if (prefersReducedMotion) {
      setDisplayValue(target);
      return;
    }

    const durationMs = 1100;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(eased * target));

      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [isInView, prefersReducedMotion, target]);

  return (
    <div
      ref={ref}
      className="rounded-3xl bg-white/65 dark:bg-[#221c16] border border-brown/12 dark:border-tan/15 p-5"
    >
      <p className="font-display text-3xl sm:text-4xl font-semibold text-green-deep dark:text-tan tabular-nums mb-1">
        {displayValue.toLocaleString()}
        {suffix}
      </p>
      <p className="text-xs sm:text-sm text-ink/75 dark:text-cream/75 leading-snug">{label}</p>
    </div>
  );
}
