import { useEffect, useRef, type ReactNode } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { MOTION_SPRING, MOTION_TRANSITION, useLiteMode } from '../motion';
import { usePointerTracker, type PointerSample } from './pointerStore';
import { useInViewport } from './useInViewport';
import { useInputMode } from './useInputMode';

export interface TiltCardProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
}

export function TiltCard({
  children,
  className = '',
  maxTilt = 6,
}: TiltCardProps) {
  const { isFine } = useInputMode();
  const { isLite, isReducedMotion } = useLiteMode();
  const tiltCandidate = isFine && !isLite;

  const cardRef = useRef<HTMLDivElement | null>(null);
  const highlightRef = useRef<HTMLDivElement | null>(null);
  const inViewport = useInViewport(cardRef, tiltCandidate);
  const tiltActive = tiltCandidate && inViewport;

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rawHighlightX = useMotionValue(0);
  const rawHighlightY = useMotionValue(0);
  const rawHighlightOpacity = useMotionValue(0);

  const rotateX = useSpring(rawRotateX, MOTION_SPRING.values);
  const rotateY = useSpring(rawRotateY, MOTION_SPRING.values);
  const highlightX = useSpring(rawHighlightX, MOTION_SPRING.values);
  const highlightY = useSpring(rawHighlightY, MOTION_SPRING.values);
  const highlightOpacity = useSpring(rawHighlightOpacity, MOTION_SPRING.values);

  const setWillChangeActive = (active: boolean) => {
    if (cardRef.current) {
      cardRef.current.style.willChange = active ? 'transform' : 'auto';
    }
    if (highlightRef.current) {
      highlightRef.current.style.willChange = active ? 'transform, opacity' : 'auto';
    }
  };

  const resetTilt = () => {
    rawRotateX.set(0);
    rawRotateY.set(0);
    rawHighlightOpacity.set(0);
  };

  // Clear will-change once springs settle back to zero
  useEffect(() => {
    if (!tiltCandidate) {
      setWillChangeActive(false);
      return;
    }

    const maybeClearWillChange = () => {
      if (
        rawHighlightOpacity.get() === 0 &&
        rawRotateX.get() === 0 &&
        rawRotateY.get() === 0 &&
        Math.abs(rotateX.get()) < 0.02 &&
        Math.abs(rotateY.get()) < 0.02 &&
        Math.abs(highlightOpacity.get()) < 0.01
      ) {
        setWillChangeActive(false);
      }
    };

    const unsubX = rotateX.on('change', maybeClearWillChange);
    const unsubY = rotateY.on('change', maybeClearWillChange);
    const unsubOp = highlightOpacity.on('change', maybeClearWillChange);

    return () => {
      unsubX();
      unsubY();
      unsubOp();
    };
  }, [tiltCandidate, rawHighlightOpacity, rawRotateX, rawRotateY, rotateX, rotateY, highlightOpacity]);

  useEffect(() => {
    if (!tiltActive) {
      resetTilt();
    }
  }, [tiltActive]);

  const handlePointerMove = (sample: PointerSample) => {
    const node = cardRef.current;
    if (!node) return;

    const rect = node.getBoundingClientRect();
    const inside =
      sample.x >= rect.left &&
      sample.x <= rect.right &&
      sample.y >= rect.top &&
      sample.y <= rect.bottom;

    if (!inside) {
      if (rawHighlightOpacity.get() !== 0) {
        resetTilt();
      }
      return;
    }

    setWillChangeActive(true);
    const localX = sample.x - rect.left;
    const localY = sample.y - rect.top;
    const halfW = Math.max(rect.width / 2, 1);
    const halfH = Math.max(rect.height / 2, 1);

    const nx = Math.max(-1, Math.min(1, (localX - halfW) / halfW));
    const ny = Math.max(-1, Math.min(1, (localY - halfH) / halfH));

    rawRotateY.set(nx * maxTilt);
    rawRotateX.set(-ny * maxTilt);
    rawHighlightX.set(localX);
    rawHighlightY.set(localY);
    rawHighlightOpacity.set(1);
  };

  usePointerTracker(tiltActive, handlePointerMove);

  // Lite mode & Touch fallback: no tilt/spotlight, but tap feedback is kept
  if (!tiltCandidate) {
    return (
      <motion.div
        whileTap={isReducedMotion ? { opacity: 0.9 } : { scale: 0.98 }}
        transition={MOTION_TRANSITION.press}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      ref={cardRef}
      onPointerLeave={resetTilt}
      whileTap={{ scale: 0.985 }}
      transition={MOTION_TRANSITION.press}
      style={{
        transformPerspective: 800,
        rotateX,
        rotateY,
      }}
      className={`relative ${className}`}
    >
      {children}
      <div
        aria-hidden="true"
        className="interaction-tilt-highlight pointer-events-none absolute inset-0 rounded-[inherit] overflow-hidden z-10"
      >
        <motion.div
          ref={highlightRef}
          style={{
            x: highlightX,
            y: highlightY,
            opacity: highlightOpacity,
            background:
              'radial-gradient(circle, rgba(232, 201, 160, 0.28) 0%, rgba(232, 201, 160, 0.08) 42%, transparent 72%)',
          }}
          className="-ml-36 -mt-36 w-72 h-72 rounded-full pointer-events-none"
        />
      </div>
    </motion.div>
  );
}
