import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { ChevronLeft, ChevronRight, Expand, X, ZoomIn, ZoomOut } from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
} from 'motion/react';
import { ClinicImage } from '../components/ClinicImage';
import { LeafSprig } from '../components/Leaf';
import { useT } from '../i18n';
import { Ripple, TiltCard, tap, useInputMode } from '../interactions';
import { MOTION_DURATION, MOTION_EASE, MOTION_SPRING, MOTION_TRANSITION, Reveal } from '../motion';
import { getGalleryItems } from '../services/storage';
import type { GalleryItem } from '../types/clinic';
import { useDocumentTitle } from '../utils/useDocumentTitle';

const CARD_HEIGHT_CLASSES = [
  'h-64 sm:h-72',
  'h-72 sm:h-88',
  'h-60 sm:h-64',
  'h-72 sm:h-80',
  'h-64 sm:h-72',
  'h-72 sm:h-84',
];

export function GalleryPage() {
  const t = useT();
  useDocumentTitle(t.galleryPage.title);
  const prefersReducedMotion = useReducedMotion();
  const { isFine } = useInputMode();

  const [items, setItems] = useState<GalleryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isZoomed, setIsZoomed] = useState(false);

  const lightboxRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const closeFocusTimerRef = useRef<number | null>(null);

  const panX = useMotionValue(0);
  const panY = useMotionValue(0);

  useEffect(() => {
    let active = true;

    async function loadGallery() {
      setIsLoading(true);
      try {
        const list = await getGalleryItems();
        if (!active) return;
        setItems(Array.isArray(list) ? list : []);
      } catch (error) {
        console.error('Failed to load gallery items:', error);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadGallery();
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const item of items) {
      if (item.category && !seen.has(item.category)) {
        seen.add(item.category);
        list.push(item.category);
      }
    }
    return list;
  }, [items]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'all') {
      return items;
    }
    return items.filter((item) => item.category === selectedCategory);
  }, [items, selectedCategory]);

  const resetZoom = useCallback(() => {
    setIsZoomed(false);
    panX.set(0);
    panY.set(0);
  }, [panX, panY]);

  const toggleZoom = useCallback(() => {
    setIsZoomed((prev) => {
      if (prev) {
        panX.set(0);
        panY.set(0);
      }
      return !prev;
    });
  }, [panX, panY]);

  useEffect(() => {
    return () => {
      if (closeFocusTimerRef.current !== null) {
        window.clearTimeout(closeFocusTimerRef.current);
      }
    };
  }, []);

  const closeLightbox = useCallback(() => {
    resetZoom();
    setLightboxIndex(null);
    if (closeFocusTimerRef.current !== null) {
      window.clearTimeout(closeFocusTimerRef.current);
    }
    closeFocusTimerRef.current = window.setTimeout(() => {
      closeFocusTimerRef.current = null;
      lastTriggerRef.current?.focus();
    }, 10);
  }, [resetZoom]);

  const goNext = useCallback(() => {
    if (filteredItems.length <= 1) return;
    resetZoom();
    setLightboxIndex((prev) =>
      prev === null ? null : (prev + 1) % filteredItems.length,
    );
  }, [filteredItems.length, resetZoom]);

  const goPrev = useCallback(() => {
    if (filteredItems.length <= 1) return;
    resetZoom();
    setLightboxIndex((prev) =>
      prev === null ? null : (prev - 1 + filteredItems.length) % filteredItems.length,
    );
  }, [filteredItems.length, resetZoom]);

  // Keyboard support (ArrowLeft, ArrowRight, Escape) + Focus Trap inside Lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 30);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeLightbox();
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
        return;
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
        return;
      }

      if (event.key === 'Tab') {
        const container = lightboxRef.current;
        if (!container) return;
        const focusables = Array.from(
          container.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [lightboxIndex, closeLightbox, goNext, goPrev]);

  const handleStagePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') {
      return;
    }
    const now = Date.now();
    const prevTap = lastTapRef.current;
    if (
      prevTap &&
      now - prevTap.time < 280 &&
      Math.hypot(event.clientX - prevTap.x, event.clientY - prevTap.y) < 28
    ) {
      lastTapRef.current = null;
      tap();
      toggleZoom();
      return;
    }
    lastTapRef.current = { time: now, x: event.clientX, y: event.clientY };
  };

  const activePhoto =
    lightboxIndex !== null ? filteredItems[lightboxIndex] ?? null : null;

  const chipSpringTransition = prefersReducedMotion
    ? { duration: MOTION_DURATION.press }
    : MOTION_SPRING.standard;

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Page Header */}
      <Reveal>
        <section className="glass-panel rounded-3xl p-7 sm:p-10 lg:p-12">
          <p className="text-xs sm:text-sm font-medium text-green-deep dark:text-tan tracking-wide mb-2">
            {t.galleryPage.eyebrow}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-ink dark:text-cream mb-3">
            {t.galleryPage.title}
          </h1>
          <p className="text-base text-ink/80 dark:text-cream/80 max-w-2xl leading-relaxed">
            {t.galleryPage.subtitle}
          </p>
        </section>
      </Reveal>

      {/* Category Filter Chips with layoutId pill & press feedback */}
      <Reveal delay={0.04}>
        <div
          role="tablist"
          aria-label={t.galleryPage.title}
          className="flex flex-wrap gap-2"
        >
          <Ripple className="inline-flex rounded-full">
            <motion.button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
              transition={MOTION_TRANSITION.press}
              onClick={() => {
                tap();
                setSelectedCategory('all');
                setLightboxIndex(null);
              }}
              className={`relative px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan ${
                selectedCategory === 'all'
                  ? 'text-cream'
                  : 'glass-panel text-ink/80 dark:text-cream/80 hover:bg-tan/25 focus-visible:bg-tan/25 dark:hover:bg-tan/15 dark:focus-visible:bg-tan/15'
              }`}
            >
              {selectedCategory === 'all' ? (
                <motion.span
                  layoutId="gallery-filter-pill"
                  transition={chipSpringTransition}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-green-deep shadow-sm"
                />
              ) : null}
              <span className="relative z-10">{t.galleryPage.allCategory}</span>
            </motion.button>
          </Ripple>

          {categories.map((category) => {
            const isSelected = selectedCategory === category;
            return (
              <Ripple key={category} className="inline-flex rounded-full">
                <motion.button
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                  transition={MOTION_TRANSITION.press}
                  onClick={() => {
                    tap();
                    setSelectedCategory(category);
                    setLightboxIndex(null);
                  }}
                  className={`relative px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan ${
                    isSelected
                      ? 'text-cream'
                      : 'glass-panel text-ink/80 dark:text-cream/80 hover:bg-tan/25 focus-visible:bg-tan/25 dark:hover:bg-tan/15 dark:focus-visible:bg-tan/15'
                  }`}
                >
                  {isSelected ? (
                    <motion.span
                      layoutId="gallery-filter-pill"
                      transition={chipSpringTransition}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-green-deep shadow-sm"
                    />
                  ) : null}
                  <span className="relative z-10">{category}</span>
                </motion.button>
              </Ripple>
            );
          })}
        </div>
      </Reveal>

      {/* Masonry / Grid */}
      {isLoading ? (
        <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="break-inside-avoid rounded-3xl overflow-hidden bg-white/75 dark:bg-[#221c16] border border-brown/10 dark:border-tan/12 animate-pulse"
            >
              <div className={`${CARD_HEIGHT_CLASSES[idx % CARD_HEIGHT_CLASSES.length]} bg-brown/12 dark:bg-tan/10`} />
              <div className="p-5 space-y-2">
                <div className="h-3.5 w-24 rounded-full bg-brown/12 dark:bg-tan/15" />
                <div className="h-5 w-2/3 rounded-full bg-brown/15 dark:bg-tan/20" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <section className="glass-panel rounded-3xl p-10 text-center max-w-xl mx-auto space-y-4">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-green-deep/10 dark:bg-tan/12 text-green-deep dark:text-tan flex items-center justify-center">
            <LeafSprig className="w-10 h-10" />
          </div>
          <h2 className="font-display text-2xl font-semibold text-ink dark:text-cream">
            {t.galleryPage.emptyTitle}
          </h2>
          <p className="text-sm text-ink/75 dark:text-cream/75">
            {t.galleryPage.emptyDescription}
          </p>
          <Ripple className="inline-flex rounded-full">
            <motion.button
              type="button"
              whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
              onClick={() => {
                tap();
                setSelectedCategory('all');
              }}
              className="tan-pill-btn text-sm"
            >
              {t.galleryPage.resetFilter}
            </motion.button>
          </Ripple>
        </section>
      ) : (
        <motion.div
          layout={!prefersReducedMotion}
          className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6"
        >
          <AnimatePresence mode="popLayout">
            {filteredItems.map((item, idx) => (
              <motion.article
                key={item.id}
                layout={!prefersReducedMotion}
                initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.96 }}
                transition={{
                  duration: prefersReducedMotion ? 0.1 : MOTION_DURATION.fast,
                  ease: MOTION_EASE,
                }}
                className="break-inside-avoid"
              >
                <TiltCard className="rounded-3xl">
                  <button
                    type="button"
                    data-cursor-label="View"
                    onClick={(e) => {
                      tap();
                      lastTriggerRef.current = e.currentTarget;
                      resetZoom();
                      setLightboxIndex(idx);
                    }}
                    aria-label={`${t.galleryPage.openPhotoPrefix} ${item.title}`}
                    className="clinic-card group w-full text-left rounded-3xl overflow-hidden bg-white/80 dark:bg-[#221c16] border border-brown/12 dark:border-tan/15 shadow-earthy focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                  >
                    <Ripple className="w-full rounded-3xl">
                      <div
                        className={`relative overflow-hidden ${CARD_HEIGHT_CLASSES[idx % CARD_HEIGHT_CLASSES.length]}`}
                      >
                        <ClinicImage
                          seed={item.photoSeed}
                          alt={item.title}
                          className="w-full h-full transition-transform duration-200 group-hover:scale-105 group-focus-visible:scale-105"
                        />
                        <span
                          className={`clinic-card-badge absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-ink/55 text-cream backdrop-blur-sm flex items-center justify-center transition-opacity duration-200 ${
                            isFine
                              ? 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
                              : 'opacity-90'
                          }`}
                        >
                          <Expand className="w-4 h-4" />
                        </span>
                      </div>
                      <div className="p-5 space-y-1.5">
                        <span className="text-xs font-medium text-green-deep dark:text-tan">
                          {item.category}
                        </span>
                        <h2 className="font-display text-lg font-semibold text-ink dark:text-cream">
                          {item.title}
                        </h2>
                        <p className="text-sm text-ink/75 dark:text-cream/75 leading-relaxed">
                          {item.caption}
                        </p>
                      </div>
                    </Ripple>
                  </button>
                </TiltCard>
              </motion.article>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Animated Lightbox with Focus Trap, Keyboard Nav, Swipe Left/Right/Down & 2x Zoom/Pan */}
      <AnimatePresence>
        {activePhoto && lightboxIndex !== null ? (
          <motion.div
            key="gallery-lightbox-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: prefersReducedMotion ? 0.1 : MOTION_DURATION.fast,
              ease: MOTION_EASE,
            }}
            onClick={closeLightbox}
            className="fixed inset-0 z-50 bg-ink/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          >
            <motion.div
              ref={lightboxRef}
              role="dialog"
              aria-modal="true"
              aria-label={activePhoto.title}
              initial={{
                opacity: 0,
                scale: prefersReducedMotion ? 1 : 0.94,
                y: prefersReducedMotion ? 0 : 12,
              }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{
                opacity: 0,
                scale: prefersReducedMotion ? 1 : 0.94,
                y: prefersReducedMotion ? 0 : 12,
              }}
              transition={{
                duration: prefersReducedMotion ? 0.1 : MOTION_DURATION.fast,
                ease: MOTION_EASE,
              }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl rounded-3xl overflow-hidden bg-cream dark:bg-[#1e1813] border border-brown/15 dark:border-tan/20 shadow-earthy"
            >
              {/* Top Controls */}
              <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-brown/12 dark:border-tan/15">
                <div className="flex items-center gap-3 text-xs sm:text-sm font-medium text-ink/75 dark:text-cream/75 tabular-nums">
                  <span className="text-green-deep dark:text-tan font-semibold">
                    {activePhoto.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {lightboxIndex + 1} {t.galleryPage.counterSeparator} {filteredItems.length}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Ripple className="rounded-full">
                    <motion.button
                      type="button"
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                      transition={MOTION_TRANSITION.press}
                      onClick={() => {
                        tap();
                        toggleZoom();
                      }}
                      aria-label={isZoomed ? 'Reset zoom' : 'Zoom image 2x'}
                      aria-pressed={isZoomed}
                      className="w-9 h-9 rounded-full border border-brown/15 dark:border-tan/25 text-ink dark:text-cream hover:bg-tan/30 focus-visible:bg-tan/30 dark:hover:bg-tan/15 dark:focus-visible:bg-tan/15 flex items-center justify-center transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                    >
                      {isZoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
                    </motion.button>
                  </Ripple>

                  <Ripple className="rounded-full">
                    <motion.button
                      ref={closeButtonRef}
                      type="button"
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                      transition={MOTION_TRANSITION.press}
                      onClick={() => {
                        tap();
                        closeLightbox();
                      }}
                      aria-label={t.galleryPage.closeLightbox}
                      className="w-9 h-9 rounded-full border border-brown/15 dark:border-tan/25 text-ink dark:text-cream hover:bg-tan/30 focus-visible:bg-tan/30 dark:hover:bg-tan/15 dark:focus-visible:bg-tan/15 flex items-center justify-center transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                    >
                      <X className="w-4 h-4" />
                    </motion.button>
                  </Ripple>
                </div>
              </div>

              {/* Photo Area with Prev/Next, Swipe Left/Right/Down, and 2x Zoom + Drag-to-Pan */}
              <div
                ref={stageRef}
                onDoubleClick={() => {
                  tap();
                  toggleZoom();
                }}
                onPointerUp={handleStagePointerUp}
                data-cursor-label={isZoomed ? 'Drag' : undefined}
                className="relative h-[48vh] sm:h-[60vh] bg-ink/10 dark:bg-black/30 overflow-hidden touch-none select-none"
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activePhoto.id}
                    initial={{ opacity: 0 }}
                    animate={{
                      opacity: 1,
                      scale: isZoomed ? 2 : 1,
                    }}
                    exit={{ opacity: 0 }}
                    transition={
                      prefersReducedMotion
                        ? { duration: MOTION_DURATION.press }
                        : {
                            opacity: { duration: MOTION_DURATION.hover, ease: MOTION_EASE },
                            scale: MOTION_SPRING.standard,
                          }
                    }
                    style={isZoomed ? { x: panX, y: panY } : undefined}
                    drag={prefersReducedMotion ? false : true}
                    dragConstraints={
                      isZoomed
                        ? { left: -220, right: 220, top: -180, bottom: 180 }
                        : { left: 0, right: 0, top: 0, bottom: 0 }
                    }
                    dragElastic={isZoomed ? 0.14 : 0.35}
                    dragSnapToOrigin={!isZoomed}
                    onDragEnd={(_, info) => {
                      if (isZoomed) return;
                      if (
                        (info.offset.y > 75 || info.velocity.y > 350) &&
                        Math.abs(info.offset.y) >= Math.abs(info.offset.x)
                      ) {
                        tap();
                        closeLightbox();
                        return;
                      }
                      if (info.offset.x < -50 || info.velocity.x < -280) {
                        tap();
                        goNext();
                      } else if (info.offset.x > 50 || info.velocity.x > 280) {
                        tap();
                        goPrev();
                      }
                    }}
                    className={`w-full h-full ${isZoomed ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'}`}
                  >
                    <ClinicImage
                      seed={activePhoto.photoSeed}
                      alt={activePhoto.title}
                      className="w-full h-full pointer-events-none"
                    />
                  </motion.div>
                </AnimatePresence>

                {filteredItems.length > 1 ? (
                  <>
                    <div className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-10">
                      <Ripple className="rounded-full">
                        <motion.button
                          type="button"
                          whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                          transition={MOTION_TRANSITION.press}
                          onClick={(e) => {
                            e.stopPropagation();
                            tap();
                            goPrev();
                          }}
                          aria-label={t.galleryPage.previousPhoto}
                          className="w-10 h-10 rounded-full bg-cream/90 dark:bg-[#1e1813]/90 text-ink dark:text-cream border border-brown/20 dark:border-tan/25 shadow-earthy hover:bg-tan focus-visible:bg-tan flex items-center justify-center transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </motion.button>
                      </Ripple>
                    </div>
                    <div className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-10">
                      <Ripple className="rounded-full">
                        <motion.button
                          type="button"
                          whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                          transition={MOTION_TRANSITION.press}
                          onClick={(e) => {
                            e.stopPropagation();
                            tap();
                            goNext();
                          }}
                          aria-label={t.galleryPage.nextPhoto}
                          className="w-10 h-10 rounded-full bg-cream/90 dark:bg-[#1e1813]/90 text-ink dark:text-cream border border-brown/20 dark:border-tan/25 shadow-earthy hover:bg-tan focus-visible:bg-tan flex items-center justify-center transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </motion.button>
                      </Ripple>
                    </div>
                  </>
                ) : null}
              </div>

              {/* Caption Footer */}
              <div className="p-5 sm:p-6 space-y-1">
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-ink dark:text-cream">
                  {activePhoto.title}
                </h2>
                <p className="text-sm text-ink/80 dark:text-cream/80 leading-relaxed">
                  {activePhoto.caption}
                </p>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
