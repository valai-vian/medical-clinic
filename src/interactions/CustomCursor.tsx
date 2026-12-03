import { useEffect, useRef } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { MOTION_SPRING } from '../motion';
import { usePointerTracker, type PointerSample } from './pointerStore';
import { useInputMode } from './useInputMode';

const HTML_CURSOR_CLASS = 'has-custom-cursor';
const LABEL_EDGE_PADDING = 10;

const NON_TEXT_INPUT_TYPES = new Set([
  'button',
  'submit',
  'reset',
  'checkbox',
  'radio',
  'file',
  'image',
  'range',
  'color',
]);

function isTextInputLike(element: Element | null): boolean {
  if (!element) return false;
  const matched = element.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]');
  if (!matched) return false;

  if (matched.tagName === 'TEXTAREA' || matched.tagName === 'SELECT') {
    return true;
  }
  if (matched instanceof HTMLElement && matched.isContentEditable) {
    return true;
  }
  if (matched instanceof HTMLInputElement) {
    return !NON_TEXT_INPUT_TYPES.has((matched.type || 'text').toLowerCase());
  }
  return false;
}

export function CustomCursor() {
  const { isFine } = useInputMode();
  const prefersReducedMotion = useReducedMotion();
  const active = isFine && !prefersReducedMotion;

  const isVisibleRef = useRef(false);
  const isPressedRef = useRef(false);
  const isHoverRef = useRef(false);
  const labelTextRef = useRef('');

  const ringWrapperRef = useRef<HTMLDivElement | null>(null);
  const labelWrapperRef = useRef<HTMLDivElement | null>(null);
  const dotWrapperRef = useRef<HTMLDivElement | null>(null);
  const labelNodeRef = useRef<HTMLSpanElement | null>(null);

  const rawX = useMotionValue(-100);
  const rawY = useMotionValue(-100);

  const dotX = useSpring(rawX, MOTION_SPRING.dot);
  const dotY = useSpring(rawY, MOTION_SPRING.dot);

  const ringX = useSpring(rawX, MOTION_SPRING.values);
  const ringY = useSpring(rawY, MOTION_SPRING.values);

  // Clamp cursor label inside viewport bounds so it never overflows any screen edge
  const labelX = useTransform(ringX, (vx) => {
    if (typeof window === 'undefined') return vx;
    const halfWidth = Math.max((labelNodeRef.current?.offsetWidth ?? 54) / 2, 22);
    const minX = halfWidth + LABEL_EDGE_PADDING;
    const maxX = Math.max(minX, window.innerWidth - halfWidth - LABEL_EDGE_PADDING);
    return Math.max(minX, Math.min(maxX, vx));
  });

  const labelY = useTransform(ringY, (vy) => {
    if (typeof window === 'undefined') return vy;
    const halfHeight = Math.max((labelNodeRef.current?.offsetHeight ?? 24) / 2, 12);
    const minY = halfHeight + LABEL_EDGE_PADDING;
    const maxY = Math.max(minY, window.innerHeight - halfHeight - LABEL_EDGE_PADDING);
    return Math.max(minY, Math.min(maxY, vy));
  });

  const dotOpacity = useMotionValue(0);
  const ringOpacity = useMotionValue(0);
  const dotScaleTarget = useMotionValue(1);
  const ringScaleTarget = useMotionValue(1);
  const fillOpacityTarget = useMotionValue(0);
  const labelOpacityTarget = useMotionValue(0);
  const labelScaleTarget = useMotionValue(0.85);

  const dotScale = useSpring(dotScaleTarget, MOTION_SPRING.values);
  const ringScale = useSpring(ringScaleTarget, MOTION_SPRING.values);
  const fillOpacity = useSpring(fillOpacityTarget, MOTION_SPRING.values);
  const labelOpacity = useSpring(labelOpacityTarget, MOTION_SPRING.values);
  const labelScale = useSpring(labelScaleTarget, MOTION_SPRING.values);

  const setCursorWillChange = (visible: boolean) => {
    const val = visible ? 'transform, opacity' : 'auto';
    if (ringWrapperRef.current) ringWrapperRef.current.style.willChange = val;
    if (labelWrapperRef.current) labelWrapperRef.current.style.willChange = val;
    if (dotWrapperRef.current) dotWrapperRef.current.style.willChange = val;
  };

  const syncVisualTargets = () => {
    if (!isVisibleRef.current) {
      dotOpacity.set(0);
      ringOpacity.set(0);
      fillOpacityTarget.set(0);
      labelOpacityTarget.set(0);
      setCursorWillChange(false);
      return;
    }

    setCursorWillChange(true);
    const hasLabel = labelTextRef.current.length > 0;
    const isHover = isHoverRef.current || hasLabel;
    const isPressed = isPressedRef.current;

    dotOpacity.set(hasLabel ? 0 : 1);
    ringOpacity.set(1);
    fillOpacityTarget.set(isHover ? 1 : 0);

    if (isPressed) {
      dotScaleTarget.set(0.7);
      ringScaleTarget.set(hasLabel ? 1.55 : isHover ? 1.25 : 0.72);
    } else if (hasLabel) {
      dotScaleTarget.set(0);
      ringScaleTarget.set(2);
    } else if (isHover) {
      dotScaleTarget.set(0.85);
      ringScaleTarget.set(1.55);
    } else {
      dotScaleTarget.set(1);
      ringScaleTarget.set(1);
    }

    labelOpacityTarget.set(hasLabel ? 1 : 0);
    labelScaleTarget.set(hasLabel ? (isPressed ? 0.92 : 1) : 0.85);
  };

  const handlePointerSample = (sample: PointerSample) => {
    rawX.set(sample.x);
    rawY.set(sample.y);

    const element = sample.target instanceof Element ? sample.target : null;

    if (!element || element.tagName === 'IFRAME' || isTextInputLike(element)) {
      isVisibleRef.current = false;
      isHoverRef.current = false;
      if (labelTextRef.current !== '') {
        labelTextRef.current = '';
        if (labelNodeRef.current) {
          labelNodeRef.current.textContent = '';
        }
      }
      syncVisualTargets();
      return;
    }

    isVisibleRef.current = true;
    const hoverTarget = element.closest(
      'a, button, [role="button"], [data-cursor="hover"], [data-cursor-label]',
    );
    const labelHost = element.closest('[data-cursor-label]');
    const nextLabel = labelHost?.getAttribute('data-cursor-label')?.trim() ?? '';

    isHoverRef.current = Boolean(hoverTarget);
    if (nextLabel !== labelTextRef.current) {
      labelTextRef.current = nextLabel;
      if (labelNodeRef.current) {
        labelNodeRef.current.textContent = nextLabel;
      }
    }

    syncVisualTargets();
  };

  usePointerTracker(active, handlePointerSample);

  useEffect(() => {
    if (!active || typeof document === 'undefined' || typeof window === 'undefined') {
      return;
    }

    const root = document.documentElement;
    root.classList.add(HTML_CURSOR_CLASS);

    const handleHide = () => {
      isVisibleRef.current = false;
      isPressedRef.current = false;
      syncVisualTargets();
    };

    const handlePointerDown = () => {
      isPressedRef.current = true;
      syncVisualTargets();
    };

    const handlePointerUp = () => {
      isPressedRef.current = false;
      syncVisualTargets();
    };

    document.addEventListener('mouseleave', handleHide, { passive: true });
    window.addEventListener('blur', handleHide, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    window.addEventListener('pointercancel', handlePointerUp, { passive: true });

    return () => {
      root.classList.remove(HTML_CURSOR_CLASS);
      document.removeEventListener('mouseleave', handleHide);
      window.removeEventListener('blur', handleHide);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [active]);

  if (!active) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[9999] pointer-events-none overflow-hidden"
    >
      {/* Outer ring following with spring */}
      <motion.div
        ref={ringWrapperRef}
        style={{ x: ringX, y: ringY }}
        className="fixed top-0 left-0 pointer-events-none"
      >
        <motion.div
          style={{ scale: ringScale, opacity: ringOpacity }}
          className="relative -ml-[18px] -mt-[18px] w-9 h-9 rounded-full border border-green-deep/60 dark:border-tan/70"
        >
          <motion.span
            style={{ opacity: fillOpacity }}
            className="absolute inset-0 rounded-full bg-tan/30"
          />
        </motion.div>
      </motion.div>

      {/* Edge-clamped high-contrast label when [data-cursor-label] is hovered */}
      <motion.div
        ref={labelWrapperRef}
        style={{ x: labelX, y: labelY }}
        className="fixed top-0 left-0 pointer-events-none"
      >
        <div className="-translate-x-1/2 -translate-y-1/2">
          <motion.span
            ref={labelNodeRef}
            style={{ scale: labelScale, opacity: labelOpacity }}
            className="inline-flex items-center justify-center rounded-full bg-ink/95 dark:bg-cream text-cream dark:text-brown-dark border border-cream/35 dark:border-brown-dark/30 ring-1 ring-black/25 dark:ring-black/20 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide whitespace-nowrap shadow-md"
          />
        </div>
      </motion.div>

      {/* Inner pointer dot */}
      <motion.div
        ref={dotWrapperRef}
        style={{ x: dotX, y: dotY }}
        className="fixed top-0 left-0 pointer-events-none"
      >
        <motion.div
          style={{ scale: dotScale, opacity: dotOpacity }}
          className="-ml-1 -mt-1 w-2 h-2 rounded-full bg-green-deep dark:bg-tan"
        />
      </motion.div>
    </div>
  );
}
