import { useEffect, useState } from 'react';

const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)';

export interface InputModeState {
  isFine: boolean;
  isTouch: boolean;
}

function queryFinePointer(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return window.matchMedia(FINE_POINTER_QUERY).matches;
}

export function useInputMode(): InputModeState {
  const [isFine, setIsFine] = useState<boolean>(() => queryFinePointer());

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const mediaQuery = window.matchMedia(FINE_POINTER_QUERY);
    const updateMode = () => {
      setIsFine(mediaQuery.matches);
    };

    updateMode();

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', updateMode);
      return () => mediaQuery.removeEventListener('change', updateMode);
    }

    mediaQuery.addListener(updateMode);
    return () => mediaQuery.removeListener(updateMode);
  }, []);

  return {
    isFine,
    isTouch: !isFine,
  };
}
