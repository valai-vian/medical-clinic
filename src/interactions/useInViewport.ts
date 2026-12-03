import { useEffect, useState, type RefObject } from 'react';

export function useInViewport(
  ref: RefObject<HTMLElement | null>,
  enabled: boolean,
  rootMargin = '0px',
): boolean {
  const [inViewport, setInViewport] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setInViewport(false);
      return;
    }

    const node = ref.current;
    if (!node) {
      setInViewport(false);
      return;
    }

    if (typeof IntersectionObserver !== 'function') {
      setInViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setInViewport(entry.isIntersecting);
        }
      },
      { rootMargin, threshold: 0 },
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
    };
  }, [ref, enabled, rootMargin]);

  return inViewport;
}
