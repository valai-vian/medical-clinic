import { useEffect, useRef } from 'react';
import { motionValue, type MotionValue } from 'motion/react';

export interface PointerSample {
  x: number;
  y: number;
  target: EventTarget | null;
}

export type PointerListener = (sample: PointerSample) => void;

export const pointerX: MotionValue<number> = motionValue(-100);
export const pointerY: MotionValue<number> = motionValue(-100);

const listeners = new Set<PointerListener>();
let activeRetainers = 0;
let isAttached = false;

function handleGlobalPointerMove(event: PointerEvent): void {
  const x = event.clientX;
  const y = event.clientY;
  pointerX.set(x);
  pointerY.set(y);

  const sample: PointerSample = {
    x,
    y,
    target: event.target,
  };

  listeners.forEach((listener) => {
    listener(sample);
  });
}

function attachGlobalListener(): void {
  if (isAttached || typeof window === 'undefined') {
    return;
  }
  window.addEventListener('pointermove', handleGlobalPointerMove, { passive: true });
  isAttached = true;
}

function detachGlobalListener(): void {
  if (!isAttached || typeof window === 'undefined') {
    return;
  }
  window.removeEventListener('pointermove', handleGlobalPointerMove);
  isAttached = false;
}

export function subscribePointer(
  listener?: PointerListener,
): () => void {
  activeRetainers += 1;
  if (listener) {
    listeners.add(listener);
  }
  attachGlobalListener();

  let unsubscribed = false;

  return () => {
    if (unsubscribed) {
      return;
    }
    unsubscribed = true;
    if (listener) {
      listeners.delete(listener);
    }
    activeRetainers = Math.max(0, activeRetainers - 1);
    if (activeRetainers === 0 && listeners.size === 0) {
      detachGlobalListener();
    }
  };
}

export function usePointerTracker(
  enabled: boolean,
  onMove?: PointerListener,
): { x: MotionValue<number>; y: MotionValue<number> } {
  const onMoveRef = useRef<PointerListener | undefined>(onMove);
  onMoveRef.current = onMove;

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const forward: PointerListener = (sample) => {
      onMoveRef.current?.(sample);
    };

    return subscribePointer(forward);
  }, [enabled]);

  return { x: pointerX, y: pointerY };
}

export const pointerStore = {
  x: pointerX,
  y: pointerY,
  subscribe: subscribePointer,
} as const;
