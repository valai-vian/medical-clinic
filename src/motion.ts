import { useEffect, useState } from 'react';

export const MOTION_EASE = [0.22, 1, 0.36, 1] as const;

export const MOTION_DURATION = {
  press: 0.12,
  hover: 0.2,
  reveal: 0.5,
  fast: 0.2,
  normal: 0.5,
  ripple: 0.5,
  slow: 0.8,
} as const;

export const MOTION_SPRING = {
  standard: { type: 'spring' as const, stiffness: 300, damping: 30 },
  values: { stiffness: 300, damping: 30 },
  dot: { stiffness: 300, damping: 30, mass: 0.18 },
  gentle: { stiffness: 300, damping: 30, mass: 0.7 },
} as const;

export const MOTION_TRANSITION = {
  hover: { duration: MOTION_DURATION.hover, ease: MOTION_EASE },
  press: { duration: MOTION_DURATION.press, ease: MOTION_EASE },
  reveal: { duration: MOTION_DURATION.reveal, ease: MOTION_EASE },
  standard: MOTION_SPRING.standard,
} as const;

interface NetworkInformationLike {
  saveData?: boolean;
  addEventListener?: (type: 'change', listener: () => void) => void;
  removeEventListener?: (type: 'change', listener: () => void) => void;
}

type NavigatorWithConnection = Navigator & {
  connection?: NetworkInformationLike;
  mozConnection?: NetworkInformationLike;
  webkitConnection?: NetworkInformationLike;
};

export interface LiteModeState {
  isLite: boolean;
  isReducedMotion: boolean;
  isLowConcurrency: boolean;
  isSaveData: boolean;
}

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function getConnection(): NetworkInformationLike | undefined {
  if (typeof navigator === 'undefined') return undefined;
  const nav = navigator as NavigatorWithConnection;
  return nav.connection ?? nav.mozConnection ?? nav.webkitConnection;
}

export function getLiteModeSnapshot(): LiteModeState {
  const isReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(REDUCED_MOTION_QUERY).matches;

  const isLowConcurrency =
    typeof navigator !== 'undefined' &&
    typeof navigator.hardwareConcurrency === 'number' &&
    navigator.hardwareConcurrency <= 4;

  const connection = getConnection();
  const isSaveData = Boolean(connection?.saveData === true);

  return {
    isLite: isReducedMotion || isLowConcurrency || isSaveData,
    isReducedMotion,
    isLowConcurrency,
    isSaveData,
  };
}

export function getIsLiteMode(): boolean {
  return getLiteModeSnapshot().isLite;
}

export function useLiteMode(): LiteModeState {
  const [state, setState] = useState<LiteModeState>(() => getLiteModeSnapshot());

  useEffect(() => {
    const sync = () => {
      const next = getLiteModeSnapshot();
      setState((prev) =>
        prev.isLite === next.isLite &&
        prev.isReducedMotion === next.isReducedMotion &&
        prev.isLowConcurrency === next.isLowConcurrency &&
        prev.isSaveData === next.isSaveData
          ? prev
          : next,
      );
    };

    sync();

    const cleanups: Array<() => void> = [];

    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      const mediaQuery = window.matchMedia(REDUCED_MOTION_QUERY);
      if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', sync);
        cleanups.push(() => mediaQuery.removeEventListener('change', sync));
      } else if (typeof mediaQuery.addListener === 'function') {
        mediaQuery.addListener(sync);
        cleanups.push(() => mediaQuery.removeListener(sync));
      }
    }

    const connection = getConnection();
    if (connection && typeof connection.addEventListener === 'function') {
      connection.addEventListener('change', sync);
      cleanups.push(() => connection.removeEventListener?.('change', sync));
    }

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, []);

  return state;
}

export {
  PageTransition,
  Reveal,
  ScrollProgressBar,
  Stagger,
  StaggerItem,
  type PageTransitionProps,
  type RevealProps,
  type StaggerItemProps,
  type StaggerProps,
} from './components/MotionPrimitives';
