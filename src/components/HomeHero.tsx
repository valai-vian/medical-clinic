import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type MouseEvent as ReactMouseEvent,
  type RefObject,
  type SVGProps,
  type TouchEvent as ReactTouchEvent,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Phone } from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { useClinicSite } from '../context/ClinicSiteContext';
import { useLanguage, useT } from '../i18n';
import {
  Magnetic,
  Ripple,
  tap,
  useInViewport,
  useInputMode,
  usePointerTracker,
  type PointerSample,
} from '../interactions';
import {
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_SPRING,
  MOTION_TRANSITION,
  useLiteMode,
} from '../motion';
import { LeafBroad, LeafOval, LeafSplit, LeafTapered } from './Leaf';

interface LeafSpec {
  id: string;
  Component: ComponentType<SVGProps<SVGSVGElement> & { className?: string }>;
  positionClass: string;
  sizeClass: string;
  colorClass: string;
  baseRotate: number;
  parallaxRange: number;
  depthFactor: number;
  rotateFactor: number;
  floatDuration: number;
  floatDelay: number;
  floatY: number;
  floatX: number;
  floatRotate: number;
}

interface LeafBurstParticle {
  id: number;
  x: number;
  y: number;
  rotate: number;
  scale: number;
  colorClass: string;
  Component: ComponentType<SVGProps<SVGSVGElement> & { className?: string }>;
}

const BURST_PRESETS: Array<{
  x: number;
  y: number;
  rotate: number;
  scale: number;
  colorClass: string;
  Component: ComponentType<SVGProps<SVGSVGElement> & { className?: string }>;
}> = [
  { x: -58, y: -42, rotate: -48, scale: 0.9, colorClass: 'text-tan', Component: LeafSplit },
  { x: -16, y: -62, rotate: 24, scale: 0.85, colorClass: 'text-[#67a875]', Component: LeafOval },
  { x: 38, y: -56, rotate: 52, scale: 1, colorClass: 'text-tan', Component: LeafTapered },
  { x: 74, y: -14, rotate: 76, scale: 0.85, colorClass: 'text-[#8cc896]', Component: LeafBroad },
  { x: 54, y: 40, rotate: 112, scale: 0.9, colorClass: 'text-[#d9b382]', Component: LeafSplit },
  { x: -10, y: 52, rotate: -135, scale: 0.8, colorClass: 'text-[#67a875]', Component: LeafOval },
  { x: -64, y: 26, rotate: -84, scale: 0.95, colorClass: 'text-tan', Component: LeafTapered },
];

const HERO_LEAVES: LeafSpec[] = [
  {
    id: 'leaf-1',
    Component: LeafSplit,
    positionClass: 'top-[6%] left-[12%]',
    sizeClass: 'w-28 h-28 sm:w-36 sm:h-36',
    colorClass: 'text-[#67a875]',
    baseRotate: -18,
    parallaxRange: 26,
    depthFactor: 18,
    rotateFactor: 3.5,
    floatDuration: 8.5,
    floatDelay: 0,
    floatY: 8,
    floatX: 4,
    floatRotate: 4,
  },
  {
    id: 'leaf-2',
    Component: LeafTapered,
    positionClass: 'top-[4%] right-[14%]',
    sizeClass: 'w-24 h-36 sm:w-28 sm:h-40',
    colorClass: 'text-tan',
    baseRotate: 14,
    parallaxRange: -22,
    depthFactor: 22,
    rotateFactor: -4,
    floatDuration: 7.2,
    floatDelay: 0.8,
    floatY: 9,
    floatX: -5,
    floatRotate: -5,
  },
  {
    id: 'leaf-3',
    Component: LeafBroad,
    positionClass: 'top-[28%] left-[28%]',
    sizeClass: 'w-32 h-32 sm:w-40 sm:h-40',
    colorClass: 'text-green-leaf',
    baseRotate: 8,
    parallaxRange: 32,
    depthFactor: 24,
    rotateFactor: 3,
    floatDuration: 9.4,
    floatDelay: 1.4,
    floatY: 10,
    floatX: 5,
    floatRotate: 3,
  },
  {
    id: 'leaf-4',
    Component: LeafOval,
    positionClass: 'top-[24%] right-[6%]',
    sizeClass: 'w-24 h-24 sm:w-28 sm:h-28',
    colorClass: 'text-brown',
    baseRotate: 32,
    parallaxRange: -16,
    depthFactor: 14,
    rotateFactor: -3,
    floatDuration: 6.4,
    floatDelay: 0.4,
    floatY: 7,
    floatX: 4,
    floatRotate: -4,
  },
  {
    id: 'leaf-5',
    Component: LeafSplit,
    positionClass: 'bottom-[14%] left-[8%]',
    sizeClass: 'w-24 h-24 sm:w-32 sm:h-32',
    colorClass: 'text-[#d9b382]',
    baseRotate: -36,
    parallaxRange: -28,
    depthFactor: 20,
    rotateFactor: 4.2,
    floatDuration: 7.8,
    floatDelay: 1.9,
    floatY: 8,
    floatX: -4,
    floatRotate: 5,
  },
  {
    id: 'leaf-6',
    Component: LeafTapered,
    positionClass: 'bottom-[8%] left-[42%]',
    sizeClass: 'w-24 h-32 sm:w-28 sm:h-36',
    colorClass: 'text-[#3d794a]',
    baseRotate: -12,
    parallaxRange: 20,
    depthFactor: 12,
    rotateFactor: -2.5,
    floatDuration: 9.8,
    floatDelay: 0.6,
    floatY: 9,
    floatX: 3,
    floatRotate: -3,
  },
  {
    id: 'leaf-7',
    Component: LeafBroad,
    positionClass: 'bottom-[10%] right-[12%]',
    sizeClass: 'w-28 h-28 sm:w-36 sm:h-36',
    colorClass: 'text-[#8c583c]',
    baseRotate: 22,
    parallaxRange: -30,
    depthFactor: 23,
    rotateFactor: 4,
    floatDuration: 6.8,
    floatDelay: 2.3,
    floatY: 7,
    floatX: -5,
    floatRotate: 4,
  },
  {
    id: 'leaf-8',
    Component: LeafOval,
    positionClass: 'top-[48%] right-[28%]',
    sizeClass: 'w-20 h-20 sm:w-24 sm:h-24',
    colorClass: 'text-tan/90',
    baseRotate: -24,
    parallaxRange: 18,
    depthFactor: 16,
    rotateFactor: -3.5,
    floatDuration: 8.1,
    floatDelay: 1.1,
    floatY: 6,
    floatX: 4,
    floatRotate: -4,
  },
];

function ParallaxLeaf({
  spec,
  scrollYProgress,
  normOffsetX,
  normOffsetY,
  disableParallax,
  disableFloat,
  inViewport,
}: {
  spec: LeafSpec;
  scrollYProgress: MotionValue<number>;
  normOffsetX: MotionValue<number>;
  normOffsetY: MotionValue<number>;
  disableParallax: boolean;
  disableFloat: boolean;
  inViewport: boolean;
}) {
  const yParallax = useTransform(
    scrollYProgress,
    [0, 1],
    [spec.parallaxRange, -spec.parallaxRange],
  );

  // Move opposite to pointer (capped at max 24px via depthFactor) or sway with touch drag
  const targetOffsetX = useTransform(normOffsetX, [-1, 1], [-spec.depthFactor, spec.depthFactor]);
  const targetOffsetY = useTransform(normOffsetY, [-1, 1], [-spec.depthFactor, spec.depthFactor]);
  const targetOffsetRotate = useTransform(
    normOffsetX,
    [-1, 1],
    [-spec.rotateFactor, spec.rotateFactor],
  );

  const springX = useSpring(targetOffsetX, MOTION_SPRING.gentle);
  const springY = useSpring(targetOffsetY, MOTION_SPRING.gentle);
  const springRotate = useSpring(targetOffsetRotate, MOTION_SPRING.gentle);

  const LeafSvg = spec.Component;
  const shouldFloat = !disableFloat && inViewport;

  return (
    <motion.div
      style={
        disableParallax
          ? undefined
          : { y: yParallax, willChange: inViewport ? 'transform' : 'auto' }
      }
      className={`absolute ${spec.positionClass} pointer-events-none select-none`}
    >
      <motion.div
        style={
          disableParallax
            ? undefined
            : {
                x: springX,
                y: springY,
                rotate: springRotate,
                willChange: inViewport ? 'transform' : 'auto',
              }
        }
      >
        <motion.div
          initial={{ rotate: spec.baseRotate }}
          animate={
            !shouldFloat
              ? { rotate: spec.baseRotate, x: 0, y: 0 }
              : {
                  y: [-spec.floatY, spec.floatY, -spec.floatY],
                  x: [-spec.floatX, spec.floatX, -spec.floatX],
                  rotate: [
                    spec.baseRotate - spec.floatRotate,
                    spec.baseRotate + spec.floatRotate,
                    spec.baseRotate - spec.floatRotate,
                  ],
                }
          }
          transition={
            !shouldFloat
              ? undefined
              : {
                  duration: spec.floatDuration,
                  delay: spec.floatDelay,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }
          }
          style={{ willChange: shouldFloat ? 'transform' : 'auto' }}
          className={`${spec.colorClass} drop-shadow-[0_10px_18px_rgba(20,16,12,0.22)]`}
        >
          <LeafSvg className={spec.sizeClass} />
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

export function HomeHero() {
  const t = useT();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const { settings } = useClinicSite();
  const heroRef = useRef<HTMLElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const burstTimersRef = useRef<number[]>([]);
  const navTimerRef = useRef<number | null>(null);
  const nextBurstIdRef = useRef(1);

  const [burstParticles, setBurstParticles] = useState<LeafBurstParticle[]>([]);

  const { isFine, isTouch } = useInputMode();
  const { isLite, isReducedMotion } = useLiteMode();
  const inViewport = useInViewport(heroRef, !isReducedMotion);
  const cursorEnabled = isFine && !isLite && inViewport;
  const touchEnabled = isTouch && !isLite && inViewport;

  const { scrollYProgress } = useScroll({
    target: heroRef as RefObject<HTMLElement>,
    offset: ['start end', 'end start'],
  });

  // Shared MotionValues driving both opposite cursor parallax, touch sway & hero glow without React re-renders
  const normOffsetX = useMotionValue(0);
  const normOffsetY = useMotionValue(0);
  const rawGlowX = useMotionValue(0);
  const rawGlowY = useMotionValue(0);
  const rawGlowOpacity = useMotionValue(0);
  const glowX = useSpring(rawGlowX, MOTION_SPRING.values);
  const glowY = useSpring(rawGlowY, MOTION_SPRING.values);
  const glowOpacity = useSpring(rawGlowOpacity, MOTION_SPRING.values);

  const setGlowWillChange = (active: boolean) => {
    if (glowRef.current) {
      glowRef.current.style.willChange = active ? 'transform, opacity' : 'auto';
    }
  };

  useEffect(() => {
    if (isLite || !inViewport) {
      normOffsetX.set(0);
      normOffsetY.set(0);
      rawGlowOpacity.set(0);
      setGlowWillChange(false);
    }
  }, [isLite, inViewport, normOffsetX, normOffsetY, rawGlowOpacity]);

  useEffect(() => {
    const unsub = glowOpacity.on('change', (val) => {
      if (rawGlowOpacity.get() === 0 && val < 0.01) {
        setGlowWillChange(false);
      }
    });
    return () => unsub();
  }, [glowOpacity, rawGlowOpacity]);

  useEffect(() => {
    const timers = burstTimersRef.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      if (navTimerRef.current !== null) {
        window.clearTimeout(navTimerRef.current);
      }
    };
  }, []);

  const handleHeroPointerMove = (sample: PointerSample) => {
    const node = heroRef.current;
    if (!node) return;

    const rect = node.getBoundingClientRect();
    const inside =
      sample.x >= rect.left &&
      sample.x <= rect.right &&
      sample.y >= rect.top &&
      sample.y <= rect.bottom;

    if (!inside) {
      if (normOffsetX.get() !== 0 || normOffsetY.get() !== 0) {
        normOffsetX.set(0);
        normOffsetY.set(0);
      }
      if (rawGlowOpacity.get() !== 0) {
        rawGlowOpacity.set(0);
      }
      return;
    }

    const localX = sample.x - rect.left;
    const localY = sample.y - rect.top;
    const halfW = Math.max(rect.width / 2, 1);
    const halfH = Math.max(rect.height / 2, 1);

    // Opposite to pointer direction
    const oppX = Math.max(-1, Math.min(1, (halfW - localX) / halfW));
    const oppY = Math.max(-1, Math.min(1, (halfH - localY) / halfH));

    normOffsetX.set(oppX);
    normOffsetY.set(oppY);

    setGlowWillChange(true);
    rawGlowX.set(localX);
    rawGlowY.set(localY);
    rawGlowOpacity.set(1);
  };

  usePointerTracker(cursorEnabled, handleHeroPointerMove);

  const handleHeroPointerLeave = () => {
    if (!cursorEnabled) return;
    normOffsetX.set(0);
    normOffsetY.set(0);
    rawGlowOpacity.set(0);
  };

  const handleHeroTouchStart = (event: ReactTouchEvent<HTMLElement>) => {
    if (!touchEnabled || event.touches.length === 0) return;
    touchStartRef.current = {
      x: event.touches[0].clientX,
      y: event.touches[0].clientY,
    };
  };

  const handleHeroTouchMove = (event: ReactTouchEvent<HTMLElement>) => {
    if (!touchEnabled || !touchStartRef.current || event.touches.length === 0) return;
    const dx = event.touches[0].clientX - touchStartRef.current.x;
    const dy = event.touches[0].clientY - touchStartRef.current.y;
    const clampedX = Math.max(-1, Math.min(1, dx / 130));
    const clampedY = Math.max(-1, Math.min(1, dy / 180));
    normOffsetX.set(clampedX);
    normOffsetY.set(clampedY * 0.5);
  };

  const handleHeroTouchEnd = () => {
    touchStartRef.current = null;
    if (!touchEnabled) return;
    normOffsetX.set(0);
    normOffsetY.set(0);
  };

  const spawnLeafBurst = () => {
    if (isLite) return;

    const batch: LeafBurstParticle[] = BURST_PRESETS.map((preset) => {
      const id = nextBurstIdRef.current;
      nextBurstIdRef.current += 1;
      return {
        id,
        ...preset,
      };
    });

    setBurstParticles((prev) => [...prev.slice(-14), ...batch]);

    const timer = window.setTimeout(() => {
      burstTimersRef.current = burstTimersRef.current.filter((id) => id !== timer);
      const batchIds = new Set(batch.map((item) => item.id));
      setBurstParticles((prev) => prev.filter((item) => !batchIds.has(item.id)));
    }, 820);
    burstTimersRef.current.push(timer);
  };

  const handleBookClick = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    tap();
    if (isLite) {
      return;
    }

    spawnLeafBurst();

    // Pause briefly on standard clicks so the 800ms leaf burst is visible before route unmount
    if (
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey &&
      event.button === 0
    ) {
      event.preventDefault();
      if (navTimerRef.current !== null) {
        window.clearTimeout(navTimerRef.current);
      }
      navTimerRef.current = window.setTimeout(() => {
        navTimerRef.current = null;
        navigate('/book');
      }, 360);
    }
  };

  const phoneHref = `tel:${settings.phone.replace(/[^\d+]/g, '')}`;
  const headline = settings.content.heroHeadline[language] || t.home.hero.headline;
  const description = settings.content.heroDescription[language] || t.home.hero.description;

  return (
    <section
      ref={heroRef}
      onPointerLeave={handleHeroPointerLeave}
      onTouchStart={handleHeroTouchStart}
      onTouchMove={handleHeroTouchMove}
      onTouchEnd={handleHeroTouchEnd}
      onTouchCancel={handleHeroTouchEnd}
      className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-green-deep via-[#246655] to-[#347457] text-cream shadow-earthy touch-pan-y"
    >
      {/* Soft cursor-following glow on the green hero background (GPU transform + opacity only) */}
      {isFine && !isLite ? (
        <div
          aria-hidden="true"
          className="interaction-spotlight-glow pointer-events-none absolute inset-0 rounded-[inherit] overflow-hidden z-0"
        >
          <motion.div
            ref={glowRef}
            style={{
              x: glowX,
              y: glowY,
              opacity: glowOpacity,
              background:
                'radial-gradient(circle, rgba(232, 201, 160, 0.22) 0%, rgba(103, 168, 117, 0.12) 38%, transparent 72%)',
            }}
            className="-ml-[230px] -mt-[230px] w-[460px] h-[460px] rounded-full pointer-events-none"
          />
        </div>
      ) : null}

      {/* Diagonal brown paper-cut geometric backdrop on the right */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-full lg:w-[54%]"
      >
        <svg
          viewBox="0 0 600 600"
          preserveAspectRatio="none"
          className="w-full h-full opacity-95"
        >
          <path
            d="M190,0 L600,0 L600,600 L45,600 C115,430 140,210 190,0 Z"
            fill="#4a2c1d"
          />
          <path
            d="M250,0 L600,0 L600,600 L125,600 C195,410 215,205 250,0 Z"
            fill="#7a4a32"
            fillOpacity="0.58"
          />
        </svg>
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-stretch gap-8 p-7 sm:p-12 lg:p-14">
        {/* Left column: Headline, Description, Primary & Secondary CTA */}
        <div className="lg:col-span-7 flex flex-col justify-center py-2 sm:py-4">
          <p className="text-xs sm:text-sm font-medium text-tan tracking-wide mb-3">
            {t.home.hero.eyebrow}
          </p>

          <h1 className="font-display text-[clamp(2rem,4.1vw,3.5rem)] leading-[1.12] font-semibold text-cream mb-5 max-w-2xl">
            {headline}
          </h1>

          <p className="text-base sm:text-lg text-cream/90 leading-relaxed max-w-xl mb-8">
            {description}
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <div className="relative inline-flex items-center justify-center">
              <Magnetic>
                <Ripple className="inline-flex rounded-full">
                  <motion.div
                    whileTap={isReducedMotion ? undefined : { scale: 0.97 }}
                    transition={MOTION_TRANSITION.press}
                  >
                    <Link
                      to="/book"
                      onClick={handleBookClick}
                      className="tan-pill-btn text-sm sm:text-base px-6 py-3"
                    >
                      {t.home.hero.primaryCta}
                    </Link>
                  </motion.div>
                </Ripple>
              </Magnetic>

              {/* 7 botanical leaf particles bursting on click/tap (transform + opacity, 800ms, auto-removed) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible z-20"
              >
                <AnimatePresence>
                  {burstParticles.map((particle) => {
                    const ParticleLeaf = particle.Component;
                    return (
                      <motion.span
                        key={particle.id}
                        initial={{ x: 0, y: 0, scale: 0.35, rotate: 0, opacity: 1 }}
                        animate={{
                          x: particle.x,
                          y: particle.y,
                          scale: particle.scale,
                          rotate: particle.rotate,
                          opacity: 0,
                        }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: MOTION_DURATION.slow, ease: MOTION_EASE }}
                        style={{ willChange: 'transform, opacity' }}
                        className={`absolute ${particle.colorClass} pointer-events-none`}
                      >
                        <ParticleLeaf className="w-4 h-4" />
                      </motion.span>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>

            <Ripple className="inline-flex rounded-full">
              <motion.a
                href={phoneHref}
                whileTap={isReducedMotion ? undefined : { scale: 0.97 }}
                transition={MOTION_TRANSITION.press}
                onClick={() => tap()}
                className="inline-flex items-center gap-2 rounded-full border border-tan/55 bg-brown-dark/25 px-5 py-3 text-sm sm:text-base font-medium text-cream hover:bg-tan/15 focus-visible:bg-tan/15 transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-tan"
              >
                <Phone className="w-4 h-4 text-tan" />
                <span>{t.home.hero.secondaryCta}</span>
              </motion.a>
            </Ripple>
          </div>
        </div>

        {/* Right column: Overlapping floating, cursor-reactive, touch-sway & parallax botanical leaves */}
        <div className="lg:col-span-5 relative min-h-[260px] sm:min-h-[320px] lg:min-h-[380px]">
          {HERO_LEAVES.map((spec) => (
            <ParallaxLeaf
              key={spec.id}
              spec={spec}
              scrollYProgress={scrollYProgress}
              normOffsetX={normOffsetX}
              normOffsetY={normOffsetY}
              disableParallax={isLite}
              disableFloat={isReducedMotion}
              inViewport={inViewport}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
