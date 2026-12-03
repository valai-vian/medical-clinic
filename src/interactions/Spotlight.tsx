import { useEffect, useRef, type ReactNode } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { MOTION_SPRING, useLiteMode } from '../motion';
import { usePointerTracker, type PointerSample } from './pointerStore';
import { useInViewport } from './useInViewport';
import { useInputMode } from './useInputMode';

export interface SpotlightProps {
  children: ReactNode;
  className?: string;
}

export function Spotlight({ children, className = '' }: SpotlightProps) {
  const { isFine } = useInputMode();
  const { isLite } = useLiteMode();
  const candidate = isFine && !isLite;

  const panelRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const inViewport = useInViewport(panelRef, candidate);
  const active = candidate && inViewport;

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rawOpacity = useMotionValue(0);

  const springX = useSpring(rawX, MOTION_SPRING.values);
  const springY = useSpring(rawY, MOTION_SPRING.values);
  const springOpacity = useSpring(rawOpacity, MOTION_SPRING.values);

  const setWillChangeActive = (isActive: boolean) => {
    if (glowRef.current) {
      glowRef.current.style.willChange = isActive ? 'transform, opacity' : 'auto';
    }
  };

  useEffect(() => {
    if (!candidate) {
      setWillChangeActive(false);
      return;
    }

    const unsub = springOpacity.on('change', (val) => {
      if (rawOpacity.get() === 0 && val < 0.01) {
        setWillChangeActive(false);
      }
    });
    return () => unsub();
  }, [candidate, rawOpacity, springOpacity]);

  useEffect(() => {
    if (!active) {
      rawOpacity.set(0);
    }
  }, [active, rawOpacity]);

  const handlePointerMove = (sample: PointerSample) => {
    const node = panelRef.current;
    if (!node) return;

    const rect = node.getBoundingClientRect();
    const inside =
      sample.x >= rect.left &&
      sample.x <= rect.right &&
      sample.y >= rect.top &&
      sample.y <= rect.bottom;

    if (!inside) {
      if (rawOpacity.get() !== 0) {
        rawOpacity.set(0);
      }
      return;
    }

    setWillChangeActive(true);
    rawX.set(sample.x - rect.left);
    rawY.set(sample.y - rect.top);
    rawOpacity.set(1);
  };

  usePointerTracker(active, handlePointerMove);

  const handleLeave = () => {
    rawOpacity.set(0);
  };

  if (!candidate) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div
      ref={panelRef}
      onPointerLeave={handleLeave}
      className={`relative overflow-hidden ${className}`}
    >
      <div
        aria-hidden="true"
        className="interaction-spotlight-glow pointer-events-none absolute inset-0 rounded-[inherit] overflow-hidden z-10"
      >
        <motion.div
          ref={glowRef}
          style={{
            x: springX,
            y: springY,
            opacity: springOpacity,
            background:
              'radial-gradient(circle, rgba(232, 201, 160, 0.22) 0%, rgba(232, 201, 160, 0.08) 42%, transparent 72%)',
          }}
          className="-ml-[180px] -mt-[180px] w-[360px] h-[360px] rounded-full pointer-events-none"
        />
      </div>
      {children}
    </div>
  );
}
