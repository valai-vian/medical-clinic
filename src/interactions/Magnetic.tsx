import { useEffect, useRef, type ReactNode } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { MOTION_SPRING, useLiteMode } from '../motion';
import { usePointerTracker, type PointerSample } from './pointerStore';
import { useInViewport } from './useInViewport';
import { useInputMode } from './useInputMode';

export interface MagneticProps {
  children: ReactNode;
  className?: string;
  strength?: number;
  radius?: number;
}

export function Magnetic({
  children,
  className = '',
  strength = 8,
  radius = 80,
}: MagneticProps) {
  const { isFine } = useInputMode();
  const { isLite } = useLiteMode();
  const candidate = isFine && !isLite;

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const inViewport = useInViewport(wrapperRef, candidate);
  const active = candidate && inViewport;

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const springX = useSpring(rawX, MOTION_SPRING.values);
  const springY = useSpring(rawY, MOTION_SPRING.values);

  const setWillChangeActive = (isActive: boolean) => {
    if (wrapperRef.current) {
      wrapperRef.current.style.willChange = isActive ? 'transform' : 'auto';
    }
  };

  useEffect(() => {
    if (!candidate) {
      setWillChangeActive(false);
      return;
    }

    const maybeClear = () => {
      if (
        rawX.get() === 0 &&
        rawY.get() === 0 &&
        Math.abs(springX.get()) < 0.05 &&
        Math.abs(springY.get()) < 0.05
      ) {
        setWillChangeActive(false);
      }
    };

    const unsubX = springX.on('change', maybeClear);
    const unsubY = springY.on('change', maybeClear);
    return () => {
      unsubX();
      unsubY();
    };
  }, [candidate, rawX, rawY, springX, springY]);

  useEffect(() => {
    if (!active) {
      rawX.set(0);
      rawY.set(0);
    }
  }, [active, rawX, rawY]);

  const handlePointerMove = (sample: PointerSample) => {
    const node = wrapperRef.current;
    if (!node) return;

    const rect = node.getBoundingClientRect();
    const dxEdge = Math.max(rect.left - sample.x, 0, sample.x - rect.right);
    const dyEdge = Math.max(rect.top - sample.y, 0, sample.y - rect.bottom);
    const edgeDist = Math.hypot(dxEdge, dyEdge);

    if (edgeDist > radius) {
      if (rawX.get() !== 0 || rawY.get() !== 0) {
        rawX.set(0);
        rawY.set(0);
      }
      return;
    }

    setWillChangeActive(true);
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const halfW = Math.max(rect.width / 2, 1);
    const halfH = Math.max(rect.height / 2, 1);

    const normX = Math.max(-1, Math.min(1, (sample.x - cx) / (halfW + radius)));
    const normY = Math.max(-1, Math.min(1, (sample.y - cy) / (halfH + radius)));
    const falloff = 1 - edgeDist / (radius + 1);

    let targetX = normX * strength * (0.5 + 0.5 * falloff);
    let targetY = normY * strength * (0.5 + 0.5 * falloff);

    const magnitude = Math.hypot(targetX, targetY);
    if (magnitude > strength) {
      const clampScale = strength / magnitude;
      targetX *= clampScale;
      targetY *= clampScale;
    }

    rawX.set(targetX);
    rawY.set(targetY);
  };

  usePointerTracker(active, handlePointerMove);

  const resetSpring = () => {
    rawX.set(0);
    rawY.set(0);
  };

  if (!candidate) {
    return <div className={`inline-block ${className}`}>{children}</div>;
  }

  return (
    <motion.div
      ref={wrapperRef}
      onPointerLeave={resetSpring}
      style={{ x: springX, y: springY }}
      className={`inline-block ${className}`}
    >
      {children}
    </motion.div>
  );
}
