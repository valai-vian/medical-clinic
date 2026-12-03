import { useCallback, useEffect, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { ChevronLeft, ChevronRight, Quote, Star } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useT } from '../i18n';
import { Ripple, tap } from '../interactions';
import { MOTION_DURATION, MOTION_EASE, MOTION_SPRING, MOTION_TRANSITION } from '../motion';
import type { Testimonial } from '../types/clinic';

interface TestimonialsCarouselProps {
  testimonials: Testimonial[];
  departmentsMap: Record<string, string>;
}

export function TestimonialsCarousel({
  testimonials,
  departmentsMap,
}: TestimonialsCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isPaused, setIsPaused] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const t = useT();

  const total = testimonials.length;

  const goNext = useCallback(() => {
    if (total <= 1) return;
    setDirection(1);
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const goPrev = useCallback(() => {
    if (total <= 1) return;
    setDirection(-1);
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  const goTo = useCallback(
    (index: number) => {
      if (index === activeIndex || index < 0 || index >= total) return;
      setDirection(index > activeIndex ? 1 : -1);
      setActiveIndex(index);
    },
    [activeIndex, total],
  );

  // Autoplay every 6 seconds, pausing on pointerdown, hover, and focus
  useEffect(() => {
    if (total <= 1 || isPaused) {
      return;
    }
    const timer = window.setInterval(() => {
      setDirection(1);
      setActiveIndex((prev) => (prev + 1) % total);
    }, 6000);

    return () => window.clearInterval(timer);
  }, [total, isPaused]);

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goNext();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goPrev();
    }
  };

  if (total === 0) {
    return null;
  }

  const current = testimonials[activeIndex] ?? testimonials[0];
  const deptName = departmentsMap[current.departmentId] ?? '';
  const canDrag = total > 1 && !prefersReducedMotion;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={t.home.testimonials.heading}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onPointerDown={() => setIsPaused(true)}
      onPointerUp={() => setIsPaused(false)}
      onPointerCancel={() => setIsPaused(false)}
      className="glass-panel rounded-3xl p-7 sm:p-10 lg:p-12 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-3 text-green-deep dark:text-tan">
          <div className="w-11 h-11 rounded-full bg-green-deep/10 dark:bg-tan/15 flex items-center justify-center shrink-0">
            <Quote className="w-5 h-5" />
          </div>
          <div className="flex items-center gap-1" aria-label={`${current.rating} out of 5 stars`}>
            {Array.from({ length: Math.max(1, Math.min(5, current.rating)) }).map((_, idx) => (
              <Star
                key={idx}
                className="w-4 h-4 fill-brown text-brown dark:fill-tan dark:text-tan"
              />
            ))}
          </div>
        </div>

        {/* Desktop & Tablet Arrow Controls */}
        <div className="flex items-center gap-2 self-end md:self-auto">
          <Ripple className="rounded-full">
            <motion.button
              type="button"
              whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
              transition={MOTION_TRANSITION.press}
              onClick={() => {
                tap();
                goPrev();
              }}
              aria-label={t.home.testimonials.prevSlide}
              className="w-10 h-10 rounded-full border border-brown/15 dark:border-tan/25 flex items-center justify-center text-ink dark:text-cream hover:bg-tan/30 focus-visible:bg-tan/30 dark:hover:bg-tan/15 dark:focus-visible:bg-tan/15 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
            >
              <ChevronLeft className="w-5 h-5" />
            </motion.button>
          </Ripple>
          <Ripple className="rounded-full">
            <motion.button
              type="button"
              whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
              transition={MOTION_TRANSITION.press}
              onClick={() => {
                tap();
                goNext();
              }}
              aria-label={t.home.testimonials.nextSlide}
              className="w-10 h-10 rounded-full border border-brown/15 dark:border-tan/25 flex items-center justify-center text-ink dark:text-cream hover:bg-tan/30 focus-visible:bg-tan/30 dark:hover:bg-tan/15 dark:focus-visible:bg-tan/15 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
            >
              <ChevronRight className="w-5 h-5" />
            </motion.button>
          </Ripple>
        </div>
      </div>

      {/* Draggable / Swipeable Slide Viewport */}
      <div
        data-cursor-label={total > 1 ? 'Drag' : undefined}
        className="mt-6 min-h-[140px] sm:min-h-[120px] flex items-center overflow-hidden"
      >
        <AnimatePresence mode="wait">
          <motion.blockquote
            key={current.id}
            initial={{
              opacity: 0,
              x: prefersReducedMotion ? 0 : direction * 28,
            }}
            animate={{ opacity: 1, x: 0 }}
            exit={{
              opacity: 0,
              x: prefersReducedMotion ? 0 : direction * -28,
            }}
            transition={{
              duration: prefersReducedMotion ? 0.12 : MOTION_DURATION.fast,
              ease: MOTION_EASE,
            }}
            drag={canDrag ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.35}
            dragSnapToOrigin
            onDragEnd={(_, info) => {
              if (!canDrag) return;
              if (info.offset.x < -48 || info.velocity.x < -280) {
                tap();
                goNext();
              } else if (info.offset.x > 48 || info.velocity.x > 280) {
                tap();
                goPrev();
              }
            }}
            className={`w-full select-none ${canDrag ? 'touch-pan-y cursor-grab active:cursor-grabbing' : ''}`}
          >
            <p className="font-display text-xl sm:text-2xl text-ink dark:text-cream leading-relaxed mb-5">
              “{current.quote}”
            </p>
            <footer className="flex flex-wrap items-center gap-2 text-sm text-ink/75 dark:text-cream/75">
              <span className="font-semibold text-ink dark:text-cream">
                {current.patientName}
              </span>
              <span aria-hidden="true">·</span>
              <span>{current.visitContext}</span>
              {deptName ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{deptName}</span>
                </>
              ) : null}
            </footer>
          </motion.blockquote>
        </AnimatePresence>
      </div>

      {/* Pagination Dots with animated layout transitions */}
      <div className="mt-8 flex items-center justify-center gap-2">
        {testimonials.map((item, idx) => {
          const isActive = idx === activeIndex;
          return (
            <motion.button
              key={item.id}
              type="button"
              layout={!prefersReducedMotion}
              transition={
                prefersReducedMotion
                  ? { duration: MOTION_DURATION.press }
                  : MOTION_SPRING.standard
              }
              whileTap={prefersReducedMotion ? undefined : { scale: 0.9 }}
              onClick={() => {
                tap();
                goTo(idx);
              }}
              aria-label={`${t.home.testimonials.goToSlide} ${idx + 1}`}
              aria-current={isActive ? 'true' : undefined}
              className={`relative h-2.5 rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan ${
                isActive
                  ? 'w-7'
                  : 'w-2.5 bg-brown/25 dark:bg-tan/30 hover:bg-brown/45 focus-visible:bg-brown/45 dark:hover:bg-tan/55 dark:focus-visible:bg-tan/55'
              }`}
            >
              {isActive ? (
                <motion.span
                  layoutId="testimonial-active-dot"
                  transition={
                    prefersReducedMotion
                      ? { duration: MOTION_DURATION.press }
                      : MOTION_SPRING.standard
                  }
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-green-deep dark:bg-tan"
                />
              ) : null}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
